package web

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/strava"
)

func (h authHandlers) syncUser(w http.ResponseWriter, r *http.Request) *auth.User {
	user := h.currentUser(r)
	if user == nil {
		writeJSONError(w, 401, "Sign in again to manage Strava imports.")
		return nil
	}
	if h.strava == nil {
		writeJSONError(w, 503, "Strava is not configured on this server.")
		return nil
	}
	w.Header().Set("Cache-Control", "no-store")
	return user
}
func (h authHandlers) syncError(w http.ResponseWriter, r *http.Request, err error) {
	status := 503
	message := "Import service is unavailable. Your saved progress is kept; try again."
	switch {
	case errors.Is(err, strava.ErrSyncStreams):
		status = 429
		message = err.Error()
	case errors.Is(err, strava.ErrJobInput):
		status = 400
		message = "Choose valid route IDs, a page or an import action."
	case errors.Is(err, strava.ErrJobNotFound):
		status = 404
		message = "Import batch not found."
	case errors.Is(err, strava.ErrJobActive):
		status = 409
		message = err.Error()
	case errors.Is(err, strava.ErrNotConnected), errors.Is(err, strava.ErrReconnect), errors.Is(err, strava.ErrRoutePermission):
		status = 401
		message = "Reconnect Strava and allow access to private routes."
	default:
		h.logger.Error("sync API failed", "operation", r.URL.Path, "request_error_type", fmt.Sprintf("%T", err))
	}
	writeJSONError(w, status, message)
}
func readSyncBody(w http.ResponseWriter, r *http.Request, out any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 256<<10)
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(out); err != nil {
		return strava.ErrJobInput
	}
	var extra any
	if decoder.Decode(&extra) != io.EOF {
		return strava.ErrJobInput
	}
	return nil
}
func (h authHandlers) syncStart(w http.ResponseWriter, r *http.Request) {
	user := h.syncUser(w, r)
	if user == nil {
		return
	}
	var body struct {
		Mode string   `json:"mode"`
		IDs  []string `json:"ids"`
	}
	if err := readSyncBody(w, r, &body); err != nil {
		h.syncError(w, r, err)
		return
	}
	job, existing, err := h.strava.StartJob(r.Context(), user.ID, body.Mode, body.IDs)
	if errors.Is(err, strava.ErrJobActive) {
		writeJSON(w, 409, map[string]any{"error": err.Error(), "job": job})
		return
	}
	if err != nil {
		h.syncError(w, r, err)
		return
	}
	writeJSON(w, http.StatusAccepted, map[string]any{"job": job, "existing": existing})
}
func (h authHandlers) syncControl(w http.ResponseWriter, r *http.Request) {
	user := h.syncUser(w, r)
	if user == nil {
		return
	}
	var body struct {
		IDs []string `json:"ids"`
	}
	if err := readSyncBody(w, r, &body); err != nil {
		h.syncError(w, r, err)
		return
	}
	err := h.strava.ControlJob(r.Context(), user.ID, chi.URLParam(r, "jobID"), chi.URLParam(r, "action"), body.IDs)
	if err != nil {
		h.syncError(w, r, err)
		return
	}
	writeJSON(w, 200, map[string]bool{"ok": true})
}
func (h authHandlers) syncState(w http.ResponseWriter, r *http.Request) {
	user := h.syncUser(w, r)
	if user == nil {
		return
	}
	state, err := h.strava.SyncState(r.Context(), user.ID)
	if err != nil {
		h.syncError(w, r, err)
		return
	}
	writeJSON(w, 200, state)
}
func syncPage(r *http.Request) (int, error) {
	raw := r.URL.Query().Get("page")
	if raw == "" {
		return 1, nil
	}
	page, err := strconv.Atoi(raw)
	if err != nil || page < 1 || page > 500 {
		return 0, strava.ErrJobInput
	}
	return page, nil
}
func (h authHandlers) syncCatalogue(w http.ResponseWriter, r *http.Request) {
	user := h.syncUser(w, r)
	if user == nil {
		return
	}
	page, err := syncPage(r)
	if err != nil {
		h.syncError(w, r, err)
		return
	}
	result, err := h.strava.Catalogue(r.Context(), user.ID, r.URL.Query().Get("q"), page)
	if err != nil {
		h.syncError(w, r, err)
		return
	}
	writeJSON(w, 200, result)
}
func (h authHandlers) syncItems(w http.ResponseWriter, r *http.Request) {
	user := h.syncUser(w, r)
	if user == nil {
		return
	}
	page, err := syncPage(r)
	if err != nil {
		h.syncError(w, r, err)
		return
	}
	result, err := h.strava.JobItems(r.Context(), user.ID, chi.URLParam(r, "jobID"), page, r.URL.Query().Get("failures") == "1")
	if err != nil {
		h.syncError(w, r, err)
		return
	}
	writeJSON(w, 200, result)
}
func (h authHandlers) syncEvents(w http.ResponseWriter, r *http.Request) {
	user := h.syncUser(w, r)
	if user == nil {
		return
	}
	// Subscribe before the first snapshot; missed NOTIFYs are recovered by snapshots.
	updates, unsubscribe, subscribeErr := h.strava.SubscribeSync(user.ID)
	if subscribeErr != nil {
		h.syncError(w, r, subscribeErr)
		return
	}
	defer unsubscribe()
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("X-Accel-Buffering", "no")
	control := http.NewResponseController(w)
	send := func() bool {
		readCtx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
		state, err := h.strava.SyncState(readCtx, user.ID)
		cancel()
		if err != nil {
			h.logger.Error("sync stream snapshot failed", "error_type", fmt.Sprintf("%T", err))
			return false
		}
		bytes, err := json.Marshal(state)
		if err != nil {
			return false
		}
		if err = control.SetWriteDeadline(time.Now().Add(5 * time.Second)); err != nil {
			return false
		}
		if _, err = fmt.Fprintf(w, "event: sync\ndata: %s\n\n", bytes); err != nil {
			return false
		}
		if control.Flush() != nil {
			return false
		}
		// A write deadline bounds this payload, not the idle heartbeat interval (in
		// HTTP/2 an expired idle deadline would otherwise reset a healthy stream).
		return control.SetWriteDeadline(time.Time{}) == nil
	}
	if !send() {
		return
	}
	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()
	lifetime := time.NewTimer(25 * time.Second)
	defer lifetime.Stop()
	// Bound update traffic and memory when many users import simultaneously.
	var throttle <-chan time.Time
	var timer *time.Timer
	defer func() {
		if timer != nil {
			timer.Stop()
		}
	}()
	for {
		select {
		case <-h.strava.SyncDone():
			return
		case <-r.Context().Done():
			return
		case <-lifetime.C:
			return // Reconnect revalidates the signed-in session.
		case <-updates:
			if timer == nil {
				timer = time.NewTimer(250 * time.Millisecond)
				throttle = timer.C
			}
		case <-throttle:
			timer = nil
			throttle = nil
			if !send() {
				return
			}
		case <-ticker.C:
			if !send() {
				return
			}
		}
	}
}

func (h authHandlers) syncHistory(w http.ResponseWriter, r *http.Request) {
	user := h.syncUser(w, r)
	if user == nil {
		return
	}
	var after int64
	if raw := r.URL.Query().Get("after"); raw != "" {
		value, err := strconv.ParseInt(raw, 10, 64)
		if err != nil || value < 0 {
			h.syncError(w, r, strava.ErrJobInput)
			return
		}
		after = value
	}
	result, err := h.strava.JobHistory(r.Context(), user.ID, chi.URLParam(r, "jobID"), after)
	if err != nil {
		h.syncError(w, r, err)
		return
	}
	writeJSON(w, 200, result)
}
