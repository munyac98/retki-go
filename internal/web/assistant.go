package web

import (
	"context"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/assistant"
	"github.com/munyac98/retki-go/internal/ratelimit"
	"github.com/munyac98/retki-go/internal/rides"
)

var assistantColor = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

func (handlers authHandlers) proposeAction(w http.ResponseWriter, r *http.Request) {
	user := handlers.currentUser(r)
	if user == nil {
		writeJSONError(w, http.StatusUnauthorized, "Sign in to use the assistant.")
		return
	}
	ride, err := handlers.rideService.GetForUser(r.Context(), user.ID, chi.URLParam(r, "rideID"), user.IsPlatformAdmin())
	if err != nil {
		writeJSONError(w, http.StatusNotFound, "Ride not found.")
		return
	}
	input, err := decodeJSONBody[struct {
		Prompt   string `json:"prompt"`
		Scope    string `json:"scope"`
		Timezone string `json:"timezone"`
	}](w, r, 4096)
	if err != nil || len(strings.TrimSpace(input.Prompt)) == 0 || len(input.Prompt) > 1600 || (input.Scope != "schedule" && input.Scope != "route") {
		writeJSONError(w, http.StatusBadRequest, "Enter a short request for a repeat or route color.")
		return
	}
	zone, err := time.LoadLocation(input.Timezone)
	if err != nil || len(input.Timezone) > 64 {
		writeJSONError(w, http.StatusBadRequest, "Choose a valid timezone.")
		return
	}
	if handlers.assistant == nil {
		writeJSONError(w, http.StatusServiceUnavailable, "The AI experiment is not configured on this server yet.")
		return
	}
	allowed, retry, err := handlers.allow(r,
		limitCheck{scope: "assistant:user", identifier: user.ID, policy: ratelimit.Policy{Rate: 6, Burst: 2, Period: time.Minute}},
		limitCheck{scope: "assistant:budget", identifier: "global", policy: ratelimit.Policy{Rate: 100, Burst: 10, Period: 24 * time.Hour}},
	)
	if err != nil {
		writeJSONError(w, http.StatusServiceUnavailable, "The assistant is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(w, retry)
		writeJSONError(w, http.StatusTooManyRequests, "The assistant's request limit was reached. Try again later.")
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 20*time.Second)
	defer cancel()
	proposal, err := handlers.assistant.Propose(ctx, input.Prompt, assistant.Context{Scope: input.Scope, Ride: ride.Name, Today: time.Now().In(zone).Format("2006-01-02"), Timezone: input.Timezone})
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}
	if !validProposal(&proposal, input.Scope) {
		writeJSONError(w, http.StatusUnprocessableEntity, "That suggestion was incomplete. Include the weekday, start time and date range, or ask for a route color.")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, proposal)
}

func validProposal(p *assistant.Proposal, scope string) bool {
	if strings.TrimSpace(p.Message) == "" || len(p.Message) > 600 {
		return false
	}
	switch p.Action {
	case "clarify":
		return p.Repeat == nil && p.Color == ""
	case "set_route_color":
		return scope == "route" && p.Repeat == nil && assistantColor.MatchString(p.Color)
	case "create_repeat":
		if scope != "schedule" || p.Repeat == nil || p.Color != "" || p.Repeat.DayOfWeek == nil || p.Repeat.StartsOn == "" || p.Repeat.StartTime == "" || p.Repeat.Timezone == "" {
			return false
		}
		v := p.Repeat
		normalized, err := rides.NormalizeScheduleInput(rides.ScheduleInput{Name: v.Name, DayOfWeek: *v.DayOfWeek, StartsOn: v.StartsOn, EndsOn: v.EndsOn, StartTime: v.StartTime, Timezone: v.Timezone, MeetupName: v.MeetupName, MeetupAddress: v.MeetupAddress, RideTypes: v.RideTypes, DropPolicy: v.DropPolicy, Notes: v.Notes, Active: true})
		if err != nil {
			return false
		}
		v.Name, v.StartTime, v.Timezone = normalized.Name, normalized.StartTime, normalized.Timezone
		v.MeetupName, v.MeetupAddress, v.Notes = normalized.MeetupName, normalized.MeetupAddress, normalized.Notes
		v.RideTypes, v.DropPolicy = normalized.RideTypes, normalized.DropPolicy
		return true
	}
	return false
}
