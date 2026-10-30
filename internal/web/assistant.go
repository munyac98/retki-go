package web

import (
	"context"
	"fmt"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/assistant"
	"github.com/munyac98/retki-go/internal/ratelimit"
)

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
		Prompt  string            `json:"prompt"`
		Context assistant.Context `json:"context"`
	}](w, r, 32<<10)
	if err != nil || len(strings.TrimSpace(input.Prompt)) == 0 || len(input.Prompt) > 2000 || !validAssistantContext(input.Context) {
		writeJSONError(w, http.StatusBadRequest, "Describe a change to the ride or route you have open.")
		return
	}
	zone, err := time.LoadLocation(input.Context.Timezone)
	if err != nil || len(input.Context.Timezone) > 64 {
		writeJSONError(w, http.StatusBadRequest, "Choose a valid timezone.")
		return
	}
	if handlers.assistant == nil {
		writeJSONError(w, http.StatusServiceUnavailable, "The AI experiment is not configured on this server yet.")
		return
	}
	userPolicy := ratelimit.Policy{Rate: 6, Burst: 2, Period: time.Minute}
	budgetPolicy := ratelimit.Policy{Rate: 100, Burst: 10, Period: 24 * time.Hour}
	if handlers.development {
		// Local testing needs a usable request pool, not a 14-minute wait after
		// ten shared calls. Production's existing safeguards stay unchanged.
		userPolicy = ratelimit.Policy{Rate: 12, Burst: 6, Period: time.Minute}
		budgetPolicy.Burst = 100
	}
	allowed, retry, err := handlers.allow(r,
		limitCheck{scope: "assistant:user", identifier: user.ID, policy: userPolicy},
		limitCheck{scope: "assistant:budget", identifier: "global", policy: budgetPolicy},
	)
	if err != nil {
		writeJSONError(w, http.StatusServiceUnavailable, "The assistant is temporarily unavailable.")
		return
	}
	if !allowed {
		setRetryAfter(w, retry)
		writeJSONError(w, http.StatusTooManyRequests, fmt.Sprintf("The app’s AI request limit was reached. Try again in %s. Your Claude account limit is separate.", assistantRetryLabel(retry)))
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), 20*time.Second)
	defer cancel()
	// Schedule calendar defaults use the form timezone, even if the browser is elsewhere.
	for _, form := range input.Context.Forms {
		if form.ID == "repeat" {
			if name, ok := rawString(form.Fields["timezone"]); ok {
				if location, e := time.LoadLocation(name); e == nil {
					zone = location
				}
			}
		}
	}
	today := time.Now().In(zone)
	input.Context.NextWeekdays = make(map[string]string, 7)
	for day := 0; day < 7; day++ {
		ahead := (day - int(today.Weekday()) + 7) % 7
		if ahead == 0 {
			ahead = 7
		}
		input.Context.NextWeekdays[strconv.Itoa(day)] = today.AddDate(0, 0, ahead).Format("2006-01-02")
	}
	input.Context.Ride = ride.Name
	input.Context.City = ride.City
	input.Context.Today = time.Now().In(zone).Format("2006-01-02")
	proposal, err := handlers.assistant.Propose(ctx, input.Prompt, input.Context)
	if err != nil {
		writeJSONError(w, http.StatusBadGateway, err.Error())
		return
	}
	if !assistant.NormalizeTripPlanProposal(&proposal, input.Context.Planning) || !resolveRepeatDates(&proposal, input.Context) || !validProposal(proposal, input.Context) {
		writeJSONError(w, http.StatusUnprocessableEntity, "The AI proposed an unsupported edit. Nothing changed. Try one operation at a time, or use the route controls.")
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	writeJSON(w, http.StatusOK, proposal)
}

func assistantRetryLabel(wait time.Duration) string {
	seconds := int(math.Ceil(wait.Seconds()))
	if seconds < 1 {
		seconds = 1
	}
	if seconds < 60 {
		return fmt.Sprintf("%d seconds", seconds)
	}
	return fmt.Sprintf("%d minutes", int(math.Ceil(float64(seconds)/60)))
}
