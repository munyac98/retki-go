package web

import (
	"encoding/json"
	"math"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/munyac98/retki-go/internal/assistant"
)

var assistantColor = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

// These form names are explicit capabilities, not arbitrary selectors or URLs.
var assistantForms = map[string]string{
	"ride":       "name city description",
	"repeat":     "name day_of_week starts_on ends_on start_time timezone meetup_name meetup_address ride_types drop_policy notes route_id",
	"one-off":    "date name start_time timezone meetup_name meetup_address notes route_id",
	"date":       "date name start_time timezone status meetup_name meetup_address ride_types drop_policy notes distance_km elevation_m",
	"assignment": "route_id",
	"route":      "name ride_type",
}

func listed(list, value string) bool {
	for _, item := range strings.Fields(list) {
		if item == value {
			return true
		}
	}
	return false
}

func rawString(raw json.RawMessage) (string, bool) {
	var value string
	err := json.Unmarshal(raw, &value)
	return value, err == nil && string(raw) != "null"
}
func textField(raw json.RawMessage, max int) bool {
	value, ok := rawString(raw)
	return ok && len(value) <= max
}
func numberField(raw json.RawMessage, min, max float64) bool {
	var value float64
	return string(raw) != "null" && json.Unmarshal(raw, &value) == nil && !math.IsNaN(value) && value >= min && value <= max
}
func booleanField(raw json.RawMessage) bool {
	var value bool
	return string(raw) != "null" && json.Unmarshal(raw, &value) == nil
}
func hexField(raw json.RawMessage) bool {
	value, ok := rawString(raw)
	return ok && assistantColor.MatchString(value)
}
func entityExists(items []assistant.Entity, id string) bool {
	for _, item := range items {
		if item.ID == id && id != "" {
			return true
		}
	}
	return false
}

func validAssistantContext(ctx assistant.Context) bool {
	if ctx.Planning != nil && (ctx.Scope != "route" || !ctx.Planning.Valid(true)) {
		return false
	}
	if ctx.Preview != nil && (ctx.Scope != "route" || !numberFinite(ctx.Preview.DistanceKM, 0, 300) || ctx.Preview.ElevationM < 0 || ctx.Preview.ElevationM > 30000) {
		return false
	}
	if len(ctx.Conversation) > 4 {
		return false
	}
	for _, turn := range ctx.Conversation {
		if len(turn.Request) > 2000 || len(turn.Response) > 600 {
			return false
		}
	}
	if ctx.Scope == "form" {
		if ctx.Route != nil || len(ctx.Forms) == 0 || len(ctx.Forms) > 3 {
			return false
		}
		seen := map[string]bool{}
		for _, form := range ctx.Forms {
			fields, ok := assistantForms[form.ID]
			if !listed("create edit", form.Mode) || !ok || seen[form.ID] || len(form.Label) > 150 || len(form.Fields) == 0 || len(form.Fields) > 16 {
				return false
			}
			seen[form.ID] = true
			for name, value := range form.Fields {
				if !listed(fields, name) || !validFormField(name, value) {
					return false
				}
			}
			for name, options := range form.Options {
				if !listed(fields, name) || len(options) > 60 {
					return false
				}
				for _, option := range options {
					if len(option.Value) > 100 || len(option.Label) > 150 {
						return false
					}
				}
			}
		}
		return true
	}
	if ctx.Scope != "route" || ctx.Route == nil || len(ctx.Forms) > 0 {
		return false
	}
	r := ctx.Route
	if r.RideType != "" && !listed("road gravel mountain_bike", r.RideType) {
		return false
	}
	if len(r.Circuits) > 8 {
		return false
	}
	circuitIDs := map[string]bool{}
	for _, circuit := range r.Circuits {
		if circuit.ID == "" || len(circuit.ID) > 100 || len(circuit.Name) > 150 || circuit.Laps < 1 || circuit.Laps > 50 || circuitIDs[circuit.ID] {
			return false
		}
		if circuit.ID != "whole-route" && circuit.Laps < 2 {
			return false
		}
		circuitIDs[circuit.ID] = true
	}
	for key, value := range r.Style {
		switch key {
		case "color", "casingColor":
			if !hexField(value) {
				return false
			}
		case "width":
			if !numberField(value, 0, 30) {
				return false
			}
		case "opacity":
			if !numberField(value, 0, 1) {
				return false
			}
		default:
			return false
		}
	}
	for key, value := range r.Labels {
		if !listed("routeName sectionNames", key) || !booleanField(value) {
			return false
		}
	}
	if len(r.Name) > 100 || r.DistanceKM < 0 || r.DistanceKM > 10000 {
		return false
	}
	for _, items := range [][]assistant.Entity{r.Variants, r.Sections, r.Markers, r.Types} {
		if len(items) > 60 {
			return false
		}
		seen := map[string]bool{}
		for _, item := range items {
			if item.ID == "" || len(item.ID) > 100 || len(item.Name) > 150 || seen[item.ID] {
				return false
			}
			seen[item.ID] = true
		}
	}
	return r.ActiveVariantID == "" || entityExists(r.Variants, r.ActiveVariantID)
}

func validFormField(name string, raw json.RawMessage) bool {
	if name == "ride_types" {
		var values []string
		if json.Unmarshal(raw, &values) != nil || values == nil || len(values) > 3 {
			return false
		}
		seen := map[string]bool{}
		for _, v := range values {
			if !listed("road gravel mountain_bike", v) || seen[v] {
				return false
			}
			seen[v] = true
		}
		return true
	}
	v, ok := rawString(raw)
	if !ok {
		return false
	}
	switch name {
	case "name", "city":
		return len(v) <= 100
	case "description", "notes":
		return len(v) <= 2000
	case "meetup_name":
		return len(v) <= 150
	case "meetup_address":
		return len(v) <= 300
	case "route_id":
		return len(v) <= 100
	case "date", "starts_on", "ends_on":
		_, err := time.Parse("2006-01-02", v)
		return v == "" || err == nil
	case "start_time":
		_, err := time.Parse("15:04", v)
		return v == "" || err == nil
	case "timezone":
		_, err := time.LoadLocation(v)
		return len(v) <= 64 && err == nil
	case "day_of_week":
		return v == "" || listed("0 1 2 3 4 5 6", v)
	case "ride_type":
		return listed("road gravel mountain_bike", v)
	case "drop_policy":
		return v == "" || listed("regroup no_drop drop", v)
	case "status":
		return listed("scheduled cancelled", v)
	case "distance_km", "elevation_m":
		if v == "" {
			return true
		}
		n, err := strconv.ParseFloat(v, 64)
		max := 1000.
		min := 0.01
		if name == "elevation_m" {
			max = 30000
			min = 0
		}
		return err == nil && !math.IsNaN(n) && n >= min && n <= max && (name != "elevation_m" || math.Trunc(n) == n)
	}
	return false
}

func validProposal(p assistant.Proposal, ctx assistant.Context) bool {
	if strings.TrimSpace(p.Message) == "" || len(p.Message) > 600 || len(p.Changes) > 12 || len(p.Question) > 300 || len(p.Deferred) > 6 {
		return false
	}
	for _, part := range p.Deferred {
		if strings.TrimSpace(part) == "" || len(part) > 200 {
			return false
		}
	}
	geometry, annotations, duplicates := false, false, 0
	placeEdits, shapeEdits := 0, 0
	for _, change := range p.Changes {
		if change.Values == nil || len(change.Values) > 16 {
			return false
		}
		if ctx.Scope == "form" {
			if len(p.Changes) != 1 || change.Type != "form.update" || len(change.Values) == 0 {
				return false
			}
			found := false
			for _, form := range ctx.Forms {
				if form.ID != change.Target {
					continue
				}
				found = true
				merged := map[string]json.RawMessage{}
				for k, v := range form.Fields {
					merged[k] = v
				}
				for k, v := range change.Values {
					if _, ok := form.Fields[k]; !ok || !validFormField(k, v) {
						return false
					}
					if options, ok := form.Options[k]; ok && k != "ride_types" {
						value, _ := rawString(v)
						allowed := false
						for _, option := range options {
							if option.Value == value {
								allowed = true
							}
						}
						if !allowed {
							return false
						}
					}
					merged[k] = v
				}
				get := func(k string) string { v, _ := rawString(merged[k]); return v }
				if _, ok := merged["name"]; ok && strings.TrimSpace(get("name")) == "" {
					return false
				}
				if form.ID == "repeat" {
					if get("day_of_week") == "" || get("start_time") == "" || (form.Mode == "create" && get("starts_on") == "") {
						return false
					}
					if end := get("ends_on"); end != "" && end < get("starts_on") {
						return false
					}
				}
				if form.ID == "date" || form.ID == "one-off" {
					if get("date") == "" || get("start_time") == "" {
						return false
					}
				}
			}
			if !found {
				return false
			}
			continue
		}
		r := ctx.Route
		if r == nil {
			return false
		}
		if change.Type == "route.plan" {
			plan, err := assistant.DecodeTripPlan(change.Values)
			return len(p.Changes) == 1 && change.Target == "" && err == nil && plan.Valid(r.HasStart)
		}
		keys := ""
		switch change.Type {
		case "route.rename":
			keys = "name"
			if change.Target != "" {
				return false
			}
		case "route.style":
			keys = "color casingColor width opacity"
			if change.Target != "" && !entityExists(r.Variants, change.Target) {
				return false
			}
		case "route.labels":
			keys = "routeName sectionNames"
			if change.Target != "" {
				return false
			}
		case "variant.rename":
			keys = "name"
			if !entityExists(r.Variants, change.Target) {
				return false
			}
		case "variant.duplicate":
			keys = "name color"
			duplicates++
			annotations = true
			if change.Target != "" || duplicates > 1 {
				return false
			}
		case "section.add":
			keys = "name fromKm toKm color annotationTypeId"
			annotations = true
			if change.Target != "" {
				return false
			}
		case "section.update":
			keys = "name color annotationTypeId"
			annotations = true
			if !entityExists(r.Sections, change.Target) {
				return false
			}
		case "marker.add":
			keys = "label kind atKm"
			annotations = true
			if change.Target != "" {
				return false
			}
		case "marker.update":
			keys = "label kind"
			annotations = true
			if !entityExists(r.Markers, change.Target) {
				return false
			}
		case "circuit.laps":
			keys = "laps"
			found := false
			for _, circuit := range r.Circuits {
				if circuit.ID == change.Target {
					found = true
				}
			}
			if !found {
				return false
			}
		case "route.finishAt", "route.via":
			keys = "query"
			if change.Type == "route.via" {
				keys = "query atKm"
			}
			geometry = true
			shapeEdits++
			placeEdits++
			if change.Target != "" || placeEdits > 1 {
				return false
			}
		case "route.closeLoop":
			geometry = true
			shapeEdits++
			if (change.Target != "" && !entityExists(r.Variants, change.Target)) || len(change.Values) != 0 {
				return false
			}
		case "route.reverse", "route.openLoop":
			geometry = true
			shapeEdits++
			if change.Target != "" || len(change.Values) != 0 {
				return false
			}
		default:
			return false
		}
		if keys != "" && len(change.Values) == 0 {
			return false
		}
		for k, v := range change.Values {
			if !listed(keys, k) {
				return false
			}
			switch k {
			case "query":
				value, ok := rawString(v)
				if !ok || len(strings.TrimSpace(value)) < 2 || len(value) > 150 {
					return false
				}
			case "name", "label":
				value, ok := rawString(v)
				if !ok || strings.TrimSpace(value) == "" || len(value) > 100 {
					return false
				}
			case "color", "casingColor":
				if !hexField(v) {
					return false
				}
			case "laps":
				min := 2.
				if change.Target == "whole-route" {
					min = 1
				}
				var count int
				if !numberField(v, min, 50) || json.Unmarshal(v, &count) != nil {
					return false
				}
			case "width":
				if !numberField(v, 2, 18) {
					return false
				}
			case "opacity":
				if !numberField(v, 0.1, 1) {
					return false
				}
			case "routeName", "sectionNames":
				if !booleanField(v) {
					return false
				}
			case "fromKm", "toKm", "atKm":
				if !numberField(v, 0, r.DistanceKM) || r.DistanceKM == 0 {
					return false
				}
			case "annotationTypeId":
				value, _ := rawString(v)
				if !entityExists(r.Types, value) {
					return false
				}
			case "kind":
				value, _ := rawString(v)
				if !listed("regroup cafe water food viewpoint photo repair first-aid toilets hazard parking lodging", value) {
					return false
				}
			}
		}
		required := ""
		switch change.Type {
		case "route.rename", "variant.rename", "variant.duplicate":
			required = "name"
		case "section.add":
			required = "name fromKm toKm"
		case "marker.add":
			required = "label kind atKm"
		case "circuit.laps":
			required = "laps"
		case "route.finishAt", "route.via":
			required = "query"
		}
		for _, k := range strings.Fields(required) {
			if _, ok := change.Values[k]; !ok {
				return false
			}
		}
		if change.Type == "section.add" {
			var from, to float64
			_ = json.Unmarshal(change.Values["fromKm"], &from)
			_ = json.Unmarshal(change.Values["toKm"], &to)
			if to <= from {
				return false
			}
		}
	}
	return !(geometry && annotations) && !(placeEdits > 0 && shapeEdits > 1)
}

// Count weekly occurrences using calendar dates (not 24-hour durations), preserving DST.
// Only a new repeat receives defaults; edits never silently acquire a new date range.
func resolveRepeatDates(p *assistant.Proposal, ctx assistant.Context) bool {
	for i := range p.Changes {
		c := &p.Changes[i]
		if c.Type != "form.update" || c.Target != "repeat" {
			continue
		}
		var form *assistant.Form
		for j := range ctx.Forms {
			if ctx.Forms[j].ID == "repeat" {
				form = &ctx.Forms[j]
				break
			}
		}
		rawCount, hasCount := c.Values["occurrences"]
		if form == nil || form.Mode != "create" {
			if hasCount {
				return false
			}
			continue
		}
		if c.Values == nil {
			return false
		}
		get := func(key string) string {
			if value, ok := c.Values[key]; ok {
				s, _ := rawString(value)
				return s
			}
			s, _ := rawString(form.Fields[key])
			return s
		}
		if get("name") == "" && ctx.Ride != "" {
			c.Values["name"], _ = json.Marshal(ctx.Ride)
		}
		day, e := strconv.Atoi(get("day_of_week"))
		if e != nil || day < 0 || day > 6 {
			return false
		}
		start := get("starts_on")
		if start == "" {
			start = ctx.NextWeekdays[strconv.Itoa(day)]
			if start == "" {
				return false
			}
			c.Values["starts_on"], _ = json.Marshal(start)
		}
		if !hasCount {
			continue
		}
		var count int
		if string(rawCount) == "null" {
			return false
		}
		if json.Unmarshal(rawCount, &count) != nil {
			return false
		}
		if count < 1 || count > 52 {
			return false
		}
		date, e := time.Parse("2006-01-02", start)
		if e != nil {
			return false
		}
		first := date.AddDate(0, 0, (day-int(date.Weekday())+7)%7)
		end := first.AddDate(0, 0, (count-1)*7).Format("2006-01-02")
		if explicit, ok := c.Values["ends_on"]; ok {
			value, valid := rawString(explicit)
			if !valid || (value != "" && value != end) {
				return false
			}
		}
		delete(c.Values, "occurrences")
		c.Values["ends_on"], _ = json.Marshal(end)
	}
	return true
}

func numberFinite(value, min, max float64) bool {
	return !math.IsNaN(value) && !math.IsInf(value, 0) && value >= min && value <= max
}
