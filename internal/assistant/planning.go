package assistant

import (
	"bytes"
	"encoding/json"
	"math"
	"strings"
)

type TripStop struct {
	Query    string  `json:"query"`
	Fraction float64 `json:"fraction"`
	Kind     string  `json:"kind,omitempty"`
}

// TripPlan describes intent only. Coordinates, POIs and road geometry are
// resolved by the app, never accepted from the model.
type TripPlan struct {
	StartQuery      string     `json:"startQuery,omitempty"`
	UseCurrentStart bool       `json:"useCurrentStart"`
	DistanceKM      float64    `json:"distanceKm"`
	RideType        string     `json:"rideType"`
	Stops           []TripStop `json:"stops"`
	Cafe            bool       `json:"cafe"`
	CafeFraction    float64    `json:"cafeFraction"`
	Preference      string     `json:"preference"`
	QuietRoads      bool       `json:"quietRoads"`
	AllowRetracing  bool       `json:"allowRetracing"`
	UseExisting     bool       `json:"useExisting"`
	KeepFirstKM     float64    `json:"keepFirstKm"`
}

func (p TripPlan) Valid(hasStart bool) bool {
	finite := func(v float64) bool { return !math.IsNaN(v) && !math.IsInf(v, 0) }
	automatic := p.DistanceKM == 0 && len(p.Stops) > 0 && p.KeepFirstKM == 0
	if !finite(p.DistanceKM) || (!automatic && (p.DistanceKM < 5 || p.DistanceKM > 150)) || len(p.StartQuery) > 150 || p.UseCurrentStart && (!hasStart || p.StartQuery != "") || !p.UseCurrentStart && len(strings.TrimSpace(p.StartQuery)) < 2 {
		return false
	}
	if p.RideType != "road" && p.RideType != "gravel" && p.RideType != "mountain_bike" {
		return false
	}
	if p.Preference != "balanced" && p.Preference != "less_climbing" && p.Preference != "more_climbing" && p.Preference != "quiet" {
		return false
	}
	if !finite(p.CafeFraction) || p.CafeFraction < .1 || p.CafeFraction > .9 || !finite(p.KeepFirstKM) || p.KeepFirstKM < 0 || (!automatic && p.KeepFirstKM >= p.DistanceKM*.8) || (len(p.Stops) > 4 || len(p.Stops) == 4 && p.Cafe) {
		return false
	}
	last := 0.
	for _, s := range p.Stops {
		if len(strings.TrimSpace(s.Query)) < 2 || len(s.Query) > 150 || !finite(s.Fraction) || s.Fraction < .05 || s.Fraction > .95 || s.Fraction < last || (s.Kind != "" && s.Kind != "cafe") {
			return false
		}
		last = s.Fraction
	}
	return true
}
func DecodeTripPlan(values map[string]json.RawMessage) (TripPlan, error) {
	raw, err := json.Marshal(values)
	if err != nil {
		return TripPlan{}, err
	}
	p := TripPlan{CafeFraction: .5, Preference: "balanced", UseExisting: true, RideType: "road"}
	decoder := json.NewDecoder(bytes.NewReader(raw))
	decoder.DisallowUnknownFields()
	err = decoder.Decode(&p)
	if p.Preference == "quiet" {
		p.Preference, p.QuietRoads = "balanced", true
	}
	return p, err
}

// Models sometimes encode an unnamed café as a named stop with query "café".
// Canonicalize that exact category alias rather than geocoding a fictitious
// business. Qualified/named places are deliberately left untouched.
func NormalizeTripPlanProposal(proposal *Proposal, prior ...*TripPlan) bool {
	for i := range proposal.Changes {
		change := &proposal.Changes[i]
		if change.Type != "route.plan" {
			continue
		}
		plan, err := DecodeTripPlan(change.Values)
		if err != nil {
			return false
		}
		stops := make([]TripStop, 0, len(plan.Stops))
		automatic := plan.Cafe
		for _, stop := range plan.Stops {
			// A park has no special routing behavior. Models can still emit this
			// descriptive tag despite the schema; retain the place as an ordinary stop.
			if stop.Kind == "park" {
				stop.Kind = ""
			}
			if len(prior) > 0 && prior[0] != nil {
				for _, known := range prior[0].Stops {
					if strings.EqualFold(strings.TrimSpace(known.Query), strings.TrimSpace(stop.Query)) {
						stop.Kind = known.Kind
						break
					}
				}
			}
			query := strings.ToLower(strings.TrimSpace(stop.Query))
			query = strings.ReplaceAll(query, "é", "e")
			generic := query == "cafe" || query == "a cafe" || query == "coffee" || query == "coffee shop" || query == "coffee stop" || query == "cafe stop"
			if generic && (stop.Kind == "cafe" || stop.Kind == "") {
				if automatic && math.Abs(plan.CafeFraction-stop.Fraction) > .001 {
					return false
				}
				plan.Cafe = true
				plan.CafeFraction = stop.Fraction
				automatic = true
				continue
			}
			stops = append(stops, stop)
		}
		plan.Stops = stops
		raw, err := json.Marshal(plan)
		if err != nil || json.Unmarshal(raw, &change.Values) != nil {
			return false
		}
	}
	return true
}
