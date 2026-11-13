package strava

import (
	"context"
	"sync"
	"time"
)

const routeListCacheTTL = 5 * time.Minute
const maxCachedRoutePages = 256

type routeCacheKey struct {
	userID    string
	athleteID int64
	page      int
}
type cachedRoutePage struct {
	value   RoutePage
	expires time.Time
	timer   *time.Timer
}
type routeCache struct {
	sync.Mutex
	pages map[routeCacheKey]*cachedRoutePage
}

func cloneRoutePage(page RoutePage) RoutePage {
	page.Routes = append([]Route{}, page.Routes...)
	for i := range page.Routes {
		if subscriber := page.Routes[i].Athlete.Subscriber; subscriber != nil {
			value := *subscriber
			page.Routes[i].Athlete.Subscriber = &value
		}
	}
	return page
}
func (s *Service) cachedRoutes(key routeCacheKey) (RoutePage, bool) {
	s.routeCache.Lock()
	defer s.routeCache.Unlock()
	entry := s.routeCache.pages[key]
	if entry == nil || !time.Now().Before(entry.expires) {
		return RoutePage{}, false
	}
	return cloneRoutePage(entry.value), true
}
func (s *Service) cacheRoutes(ctx context.Context, key routeCacheKey, page RoutePage) error {
	s.routeCache.Lock()
	defer s.routeCache.Unlock()
	// A request finishing after disconnect must not repopulate private cached data.
	var connected bool
	err := s.pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM strava_connections WHERE user_id=$1 AND athlete_id=$2 AND granted_scope='read_all')`, key.userID, key.athleteID).Scan(&connected)
	if err != nil {
		return err
	}
	if !connected {
		return ErrNotConnected
	}
	if s.routeCache.pages == nil {
		s.routeCache.pages = make(map[routeCacheKey]*cachedRoutePage)
	}
	if old := s.routeCache.pages[key]; old != nil {
		old.timer.Stop()
	}
	if len(s.routeCache.pages) >= maxCachedRoutePages {
		for k, old := range s.routeCache.pages {
			old.timer.Stop()
			delete(s.routeCache.pages, k)
			break
		}
	}
	entry := &cachedRoutePage{value: cloneRoutePage(page), expires: time.Now().Add(routeListCacheTTL)}
	s.routeCache.pages[key] = entry
	entry.timer = time.AfterFunc(routeListCacheTTL, func() {
		s.routeCache.Lock()
		defer s.routeCache.Unlock()
		if s.routeCache.pages[key] == entry {
			delete(s.routeCache.pages, key)
		}
	})
	return nil
}
func (s *Service) ClearRouteCache(userID string) {
	s.routeCache.Lock()
	defer s.routeCache.Unlock()
	for key, entry := range s.routeCache.pages {
		if key.userID == userID {
			entry.timer.Stop()
			delete(s.routeCache.pages, key)
		}
	}
}
