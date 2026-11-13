package strava

import (
	"context"
	"errors"
	"log/slog"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
)

// Notifications are hints. A bounded signal wakes subscribers to read durable state.
// One PostgreSQL listener per process serves every browser connection.
type syncHub struct {
	mu        sync.Mutex
	listeners map[chan struct{}]string
	work      chan struct{}
}

func newSyncHub() *syncHub {
	return &syncHub{listeners: make(map[chan struct{}]string), work: make(chan struct{}, 1)}
}
func (h *syncHub) wake() {
	select {
	case h.work <- struct{}{}:
	default:
	}
}
func (h *syncHub) publish(owner string) {
	h.mu.Lock()
	defer h.mu.Unlock()
	for ch, user := range h.listeners {
		if owner != "" && user != owner {
			continue
		}
		select {
		case ch <- struct{}{}:
		default:
		}
	}
	h.wake()
}

var ErrSyncStreams = errors.New("Too many live import views are open. Close another tab and retry.")

func (s *Service) SubscribeSync(owner string) (<-chan struct{}, func(), error) {
	ch := make(chan struct{}, 1)
	s.hub.mu.Lock()
	defer s.hub.mu.Unlock()
	count := 0
	for _, user := range s.hub.listeners {
		if user == owner {
			count++
		}
	}
	if count >= 5 || len(s.hub.listeners) >= 500 {
		return nil, nil, ErrSyncStreams
	}
	s.hub.listeners[ch] = owner
	return ch, func() { s.hub.mu.Lock(); delete(s.hub.listeners, ch); s.hub.mu.Unlock() }, nil
}
func (s *Service) listenSync(ctx context.Context, logger *slog.Logger) {
	for ctx.Err() == nil {
		err := s.listenOnce(ctx)
		if ctx.Err() != nil {
			return
		}
		logger.Error("sync event listener disconnected; reconnecting", "error_type", safeErrorType(err))
		timer := time.NewTimer(time.Second)
		select {
		case <-ctx.Done():
			timer.Stop()
			return
		case <-timer.C:
		}
	}
}
func (s *Service) listenOnce(ctx context.Context) error {
	cfg := s.pool.Config().ConnConfig.Copy()
	conn, err := pgx.ConnectConfig(ctx, cfg)
	if err != nil {
		return err
	}
	defer func() {
		closeCtx, cancel := context.WithTimeout(context.Background(), time.Second)
		defer cancel()
		conn.Close(closeCtx)
	}()
	if _, err = conn.Exec(ctx, `LISTEN retki_sync`); err != nil {
		return err
	}
	s.hub.publish("") // Reconnection always reloads state, including missed commits.
	for {
		notification, err := conn.WaitForNotification(ctx)
		if err != nil {
			return err
		}
		lookup, cancel := context.WithTimeout(ctx, 3*time.Second)
		var owner string
		err = conn.QueryRow(lookup, `SELECT owner_id::text FROM sync_jobs WHERE id=$1`, notification.Payload).Scan(&owner)
		cancel()
		if errors.Is(err, pgx.ErrNoRows) {
			continue
		}
		if err != nil {
			return err
		}
		s.hub.publish(owner)
	}
}
