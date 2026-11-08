package web

import (
	"encoding/json"
	"math"
	"strconv"
	"strings"
	"time"

	"github.com/munyac98/retki-go/internal/assistant"
)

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
func validAssistantContext(ctx assistant.Context) bool {
	if len(ctx.Conversation) > 4 {
		return false
	}
	for _, turn := range ctx.Conversation {
		if len(turn.Request) > 2000 || len(turn.Response) > 600 {
			return false
		}
	}
	if ctx.Scope == "form" {
		if len(ctx.Forms) == 0 || len(ctx.Forms) > 3 {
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
	return false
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
	if strings.TrimSpace(p.Message) == "" || len(p.Message) > 600 || len(p.Changes) > 1 || len(p.Question) > 300 || len(p.Deferred) > 6 {
		return false
	}
	for _, part := range p.Deferred {
		if strings.TrimSpace(part) == "" || len(part) > 200 {
			return false
		}
	}
	if ctx.Scope != "form" {
		return false
	}
	for _, change := range p.Changes {
		if change.Values == nil || len(change.Values) > 16 {
			return false
		}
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
	}
	return true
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
