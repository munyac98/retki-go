package strava

import (
	"context"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net/url"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrState = errors.New("Strava connection expired or was already used; start connecting again")
var ErrNotConnected = errors.New("no Strava account is connected")

type Status struct {
	Connected     bool
	Subscriber    *bool
	CheckedAt     time.Time
	CanReadRoutes bool
}
type Service struct {
	routeCache routeCache
	pool       *pgxpool.Pool
	client     *Client
	cipher     cipher.AEAD
	hub        *syncHub
	syncDone   <-chan struct{}
}

func NewService(pool *pgxpool.Pool, config Config) (*Service, error) {
	if err := config.Validate(); err != nil {
		return nil, err
	}
	aead, err := newCipher(config.EncryptionKey)
	if err != nil {
		return nil, err
	}
	client := NewClient(config)
	client.budget = &budget{
		pool: pool, application: "strava:" + config.ClientID,
		defaults: [4]int{positive(config.OverallShort, 200), positive(config.OverallDay, 2000), positive(config.ReadShort, 100), positive(config.ReadDay, 1000)},
		reserve:  max(0, config.InteractiveReserve), now: time.Now,
	}
	return &Service{pool: pool, client: client, cipher: aead, hub: newSyncHub()}, nil
}

// A transaction-scoped lock also serializes refresh, reconnect and disconnect
// when several requests or app instances act for the same user.
func (s *Service) lock(ctx context.Context, userID string) (pgx.Tx, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return nil, err
	}
	if _, err = tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended($1, 17423))", userID); err != nil {
		tx.Rollback(ctx)
		return nil, err
	}
	return tx, nil
}
func (s *Service) Begin(ctx context.Context, userID string) (string, string, error) {
	var bytes [32]byte
	rand.Read(bytes[:])
	state := base64.RawURLEncoding.EncodeToString(bytes[:])
	hash := sha256.Sum256([]byte(state))
	tx, err := s.lock(ctx, userID)
	if err != nil {
		return "", "", err
	}
	defer tx.Rollback(ctx)
	_, err = tx.Exec(ctx, `INSERT INTO strava_oauth_states(user_id,state_hash,expires_at) VALUES($1,$2,now()+interval '10 minutes') ON CONFLICT(user_id) DO UPDATE SET state_hash=EXCLUDED.state_hash,expires_at=EXCLUDED.expires_at`, userID, hash[:])
	if err != nil {
		return "", "", err
	}
	if err = tx.Commit(ctx); err != nil {
		return "", "", err
	}
	return state, s.client.AuthorizeURL(state), nil
}
func (s *Service) Complete(ctx context.Context, userID, state, code string) error {
	if state == "" || code == "" {
		return ErrState
	}
	hash := sha256.Sum256([]byte(state))
	tx, err := s.lock(ctx, userID)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	tag, err := tx.Exec(ctx, `DELETE FROM strava_oauth_states WHERE user_id=$1 AND state_hash=$2 AND expires_at>now()`, userID, hash[:])
	if err != nil {
		return err
	}
	if tag.RowsAffected() != 1 {
		return ErrState
	}
	result, err := s.client.token(ctx, url.Values{"grant_type": {"authorization_code"}, "code": {code}, "redirect_uri": {s.client.config.RedirectURL}})
	if err != nil {
		return err
	}
	if result.Athlete.ID <= 0 {
		return errors.New("Strava returned no athlete identity")
	}
	payload, err := json.Marshal(result.tokens)
	if err != nil {
		return err
	}
	_, err = tx.Exec(ctx, `INSERT INTO strava_connections(user_id,athlete_id,encrypted_tokens,subscriber,granted_scope) VALUES($1,$2,$3,$4,'read_all') ON CONFLICT(user_id) DO UPDATE SET athlete_id=EXCLUDED.athlete_id,encrypted_tokens=EXCLUDED.encrypted_tokens,subscriber=EXCLUDED.subscriber,granted_scope=EXCLUDED.granted_scope,checked_at=now(),generation=gen_random_uuid()`, userID, result.Athlete.ID, encrypt(s.cipher, userID, payload), result.Athlete.Subscriber)
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return errors.New("that Strava account is already connected to another user")
	}
	if err != nil {
		return err
	}
	if err = s.pauseSync(ctx, tx, userID); err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, `DELETE FROM strava_catalogue WHERE owner_id=$1`, userID); err != nil {
		return err
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	s.ClearRouteCache(userID)
	return nil
}
func (s *Service) Status(ctx context.Context, userID string) (Status, error) {
	var status Status
	err := s.pool.QueryRow(ctx, `SELECT subscriber,checked_at,granted_scope='read_all' FROM strava_connections WHERE user_id=$1`, userID).Scan(&status.Subscriber, &status.CheckedAt, &status.CanReadRoutes)
	if errors.Is(err, pgx.ErrNoRows) {
		return status, nil
	}
	status.Connected = err == nil
	return status, err
}
func (s *Service) loadTokens(ctx context.Context, tx pgx.Tx, userID string) (tokens, error) {
	var encrypted []byte
	var result tokens
	err := tx.QueryRow(ctx, `SELECT encrypted_tokens FROM strava_connections WHERE user_id=$1`, userID).Scan(&encrypted)
	if errors.Is(err, pgx.ErrNoRows) {
		return result, ErrNotConnected
	}
	if err != nil {
		return result, err
	}
	plaintext, err := decrypt(s.cipher, userID, encrypted)
	if err != nil {
		return result, err
	}
	err = json.Unmarshal(plaintext, &result)
	return result, err
}
func (s *Service) credentials(ctx context.Context, userID string, routes bool) (tokens, int64, error) {
	tx, err := s.lock(ctx, userID)
	if err != nil {
		return tokens{}, 0, err
	}
	defer tx.Rollback(ctx)
	current, err := s.loadTokens(ctx, tx, userID)
	if err != nil {
		return tokens{}, 0, err
	}
	var athleteID int64
	var scope string
	if err = tx.QueryRow(ctx, "SELECT athlete_id,granted_scope FROM strava_connections WHERE user_id=$1", userID).Scan(&athleteID, &scope); err != nil {
		return tokens{}, 0, err
	}
	if routes && scope != "read_all" {
		return tokens{}, 0, ErrRoutePermission
	}

	if current.Expires <= time.Now().Add(time.Minute).Unix() {
		result, err := s.client.token(ctx, url.Values{"grant_type": {"refresh_token"}, "refresh_token": {current.Refresh}})
		if err != nil {
			return tokens{}, 0, err
		}
		current = result.tokens
		payload, err := json.Marshal(current)
		if err != nil {
			return tokens{}, 0, err
		}
		if _, err = tx.Exec(ctx, `UPDATE strava_connections SET encrypted_tokens=$2 WHERE user_id=$1`, userID, encrypt(s.cipher, userID, payload)); err != nil {
			return tokens{}, 0, err
		}
	}
	// Persist rotated refresh tokens before making another fallible external request.
	if err = tx.Commit(ctx); err != nil {
		return tokens{}, 0, err
	}
	return current, athleteID, nil
}
func (s *Service) Refresh(ctx context.Context, userID string) error {
	current, _, err := s.credentials(ctx, userID, false)
	if err != nil {
		return err
	}

	profile, err := s.client.profile(ctx, current.Access)
	if err != nil {
		return err
	}
	tag, err := s.pool.Exec(ctx, `UPDATE strava_connections SET subscriber=$3,checked_at=now() WHERE user_id=$1 AND athlete_id=$2`, userID, profile.ID, profile.Subscriber)
	if err != nil {
		return err
	}
	if tag.RowsAffected() != 1 {
		return ErrNotConnected
	}
	return nil
}
func (s *Service) Disconnect(ctx context.Context, userID string) error {
	tx, err := s.lock(ctx, userID)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	current, err := s.loadTokens(ctx, tx, userID)
	if err != nil && !errors.Is(err, ErrNotConnected) {
		return err
	}
	if err == nil {
		if err = s.client.revoke(ctx, current.Refresh); err != nil {
			return err
		}
	}
	if _, err = tx.Exec(ctx, `DELETE FROM strava_catalogue WHERE owner_id=$1`, userID); err != nil {
		return err
	}
	if err = s.pauseSync(ctx, tx, userID); err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, `DELETE FROM strava_connections WHERE user_id=$1`, userID); err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, `DELETE FROM strava_oauth_states WHERE user_id=$1`, userID); err != nil {
		return err
	}
	if err = tx.Commit(ctx); err != nil {
		return err
	}
	s.ClearRouteCache(userID)
	return nil
}

func positive(n, fallback int) int {
	if n > 0 {
		return n
	}
	return fallback
}

func (s *Service) SyncDone() <-chan struct{} { return s.syncDone }

// Connection changes and attempt invalidation commit together under the user lock.
func (s *Service) pauseSync(ctx context.Context, tx pgx.Tx, owner string) error {
	rows, err := tx.Query(ctx, `UPDATE sync_jobs SET state='reconnect',error_code='reconnect_required',error_message='Reconnect the same Strava account to resume.',lease_token=NULL,lease_until=NULL WHERE owner_id=$1 AND finished_at IS NULL RETURNING id::text`, owner)
	if err != nil {
		return err
	}
	ids := []string{}
	for rows.Next() {
		var id string
		if err = rows.Scan(&id); err != nil {
			rows.Close()
			return err
		}
		ids = append(ids, id)
	}
	rows.Close()
	if err = rows.Err(); err != nil {
		return err
	}
	for _, id := range ids {
		if err = emitSync(ctx, tx, id, "connection_changed"); err != nil {
			return err
		}
	}
	_, err = tx.Exec(ctx, `UPDATE sync_worker_slots SET job_id=NULL,lease_token=NULL,lease_until=NULL WHERE job_id=ANY($1::uuid[])`, ids)
	return err
}
