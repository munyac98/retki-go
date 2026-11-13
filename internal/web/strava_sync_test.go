package web

import (
	"bufio"
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/dbtest"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/strava"
)

type syncSessionStore struct {
	auth.Store
	owner string
}

func (s syncSessionStore) UserForSession(context.Context, []byte, time.Time) (auth.User, error) {
	return auth.User{ID: s.owner, Email: "sync@example.test"}, nil
}
func TestPostgresSyncAPIIsDurableAndOwnerScoped(t *testing.T) {
	pool := dbtest.Open(t)
	ctx := context.Background()
	owner := dbtest.User(t, pool, "sync-api-"+dbtest.Unique(t)+"@example.test")
	other := dbtest.User(t, pool, "sync-other-"+dbtest.Unique(t)+"@example.test")
	t.Cleanup(func() { pool.Exec(ctx, `DELETE FROM users WHERE id=ANY($1::uuid[])`, []string{owner, other}) })
	clientID := fmt.Sprint(time.Now().UnixNano())
	s, err := strava.NewService(pool, strava.Config{ClientID: clientID, ClientSecret: "secret", RedirectURL: "http://localhost:3001/settings/strava/callback", EncryptionKey: base64.StdEncoding.EncodeToString(bytes.Repeat([]byte{1}, 32))})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { pool.Exec(ctx, `DELETE FROM provider_rate_limits WHERE application_id=$1`, "strava:"+clientID) })
	if _, err = pool.Exec(ctx, `INSERT INTO strava_connections(user_id,athlete_id,encrypted_tokens,granted_scope) VALUES($1,$2,'encrypted'::bytea,'read_all')`, owner, time.Now().UnixNano()); err != nil {
		t.Fatal(err)
	}
	handler := func(user string) http.Handler {
		return NewHandler(Dependencies{Strava: s, Auth: auth.NewService(syncSessionStore{owner: user}, nil, auth.Config{}), Routes: routelib.NewService(routeStoreStub{}, nil), Logger: slog.New(slog.NewTextHandler(io.Discard, nil))})
	}
	// The request queues a batch without downloading anything or starting workers.
	response := serve(handler(owner), http.MethodPost, "/api/strava/jobs", `{"mode":"selected","ids":["9007199254740993"]}`, true)
	if response.Code != 202 {
		t.Fatalf("start=%d %s", response.Code, response.Body.String())
	}
	var started struct {
		Job strava.Job `json:"job"`
	}
	if err = json.Unmarshal(response.Body.Bytes(), &started); err != nil {
		t.Fatal(err)
	}
	if started.Job.ID == "" || started.Job.Counts["queued"] != 1 {
		t.Fatalf("start=%+v", started)
	}
	id := started.Job.ID
	duplicate := serve(handler(owner), http.MethodPost, "/api/strava/jobs", `{"mode":"selected","ids":["9007199254740993"]}`, true)
	if duplicate.Code != 202 || !strings.Contains(duplicate.Body.String(), id) {
		t.Fatal("duplicate start did not return persisted job")
	}
	conflict := serve(handler(owner), http.MethodPost, "/api/strava/jobs", `{"mode":"all","ids":[]}`, true)
	if conflict.Code != 409 || !strings.Contains(conflict.Body.String(), id) {
		t.Fatal("different selection silently replaced existing batch")
	}
	for _, test := range []struct {
		path, method, body string
		status             int
	}{
		{"/api/strava/jobs/" + id + "/items", "GET", "", 404},
		{"/api/strava/jobs/" + id + "/cancel", "POST", "{}", 404},
	} {
		out := serve(handler(other), test.method, test.path, test.body, true)
		if out.Code != test.status {
			t.Fatalf("other user %s=%d", test.path, out.Code)
		}
	}
	unauthorized := serve(handler(owner), "GET", "/api/strava/events", "", false)
	if unauthorized.Code != 401 {
		t.Fatal("anonymous stream allowed")
	}
	// Real network ResponseWriter verifies Flush/deadline support through middleware.
	server := httptest.NewServer(handler(owner))
	defer server.Close()
	streamCtx, cancel := context.WithCancel(ctx)
	request, _ := http.NewRequestWithContext(streamCtx, "GET", server.URL+"/api/strava/events", nil)
	request.AddCookie(&http.Cookie{Name: sessionCookieName, Value: testSession})
	client := &http.Client{Timeout: 2 * time.Second}
	stream, err := client.Do(request)
	if err != nil {
		cancel()
		t.Fatal(err)
	}
	reader := bufio.NewReader(stream.Body)
	line, err := reader.ReadString('\n')
	if err != nil {
		t.Fatal(err)
	}
	payload, err := reader.ReadString('\n')
	if err != nil {
		t.Fatal(err)
	}
	if line != "event: sync\n" || !strings.Contains(payload, id) || !strings.Contains(payload, `"queued":1`) {
		t.Fatalf("snapshot=%s%s", line, payload)
	}
	if strings.Contains(payload, `"quotas"`) {
		t.Fatal("SSE exposed shared operational quota details")
	}
	cancel()
	stream.Body.Close()
	cancelled := serve(handler(owner), "POST", "/api/strava/jobs/"+id+"/cancel", "{}", true)
	if cancelled.Code != 200 {
		t.Fatal(cancelled.Body.String())
	}
	snapshot := serve(handler(owner), "GET", "/api/strava/sync", "", true)
	if snapshot.Code != 200 || !strings.Contains(snapshot.Body.String(), `"state":"cancelled"`) {
		t.Fatal("cancel did not persist")
	}
	if strings.Contains(snapshot.Body.String(), `"quotas"`) {
		t.Fatal("sync API exposed shared operational quota details")
	}

	invalid := serve(handler(owner), "POST", "/api/strava/jobs", `{"mode":"selected","ids":[9007199254740993]}`, true)
	if invalid.Code != 400 {
		t.Fatal("numeric JSON ID accepted without precision protection")
	}
}
