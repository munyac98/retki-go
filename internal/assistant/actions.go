package assistant

import "encoding/json"

// Context is a compact description of editable state, never route geometry or credentials.
type Context struct {
	Planning     *TripPlan         `json:"planning,omitempty"`
	Preview      *TripPreview      `json:"preview,omitempty"`
	NextWeekdays map[string]string `json:"nextWeekdays,omitempty"`
	City         string            `json:"city,omitempty"`
	Scope        string            `json:"scope"`
	Ride         string            `json:"ride"`
	Today        string            `json:"today"`
	Timezone     string            `json:"timezone"`
	Forms        []Form            `json:"forms,omitempty"`
	Route        *RouteContext     `json:"route,omitempty"`
	Conversation []Turn            `json:"conversation,omitempty"`
}
type Turn struct {
	Request  string `json:"request"`
	Response string `json:"response"`
}
type Form struct {
	Mode    string                     `json:"mode"`
	ID      string                     `json:"id"`
	Label   string                     `json:"label"`
	Fields  map[string]json.RawMessage `json:"fields"`
	Options map[string][]Option        `json:"options,omitempty"`
}
type Option struct {
	Value string `json:"value"`
	Label string `json:"label"`
}
type Entity struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}
type CircuitContext struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Laps int    `json:"laps"`
}
type TripPreview struct {
	DistanceKM float64 `json:"distanceKm"`
	ElevationM int     `json:"elevationM"`
}
type RouteContext struct {
	HasStart        bool                       `json:"hasStart"`
	RideType        string                     `json:"rideType,omitempty"`
	Circuits        []CircuitContext           `json:"circuits"`
	Style           map[string]json.RawMessage `json:"style,omitempty"`
	Labels          map[string]json.RawMessage `json:"labels,omitempty"`
	Name            string                     `json:"name"`
	ActiveVariantID string                     `json:"activeVariantId"`
	DistanceKM      float64                    `json:"distanceKm"`
	Closed          bool                       `json:"closed"`
	Variants        []Entity                   `json:"variants"`
	Sections        []Entity                   `json:"sections"`
	Markers         []Entity                   `json:"markers"`
	Types           []Entity                   `json:"sectionTypes"`
}
type Change struct {
	Type   string                     `json:"type"`
	Target string                     `json:"target,omitempty"`
	Values map[string]json.RawMessage `json:"values"`
}
type Proposal struct {
	Question string   `json:"question,omitempty"`
	Deferred []string `json:"deferred,omitempty"`
	Message  string   `json:"message"`
	Changes  []Change `json:"changes"`
}

var proposalSchema = json.RawMessage(`{"type":"object","additionalProperties":false,"required":["message","changes"],"properties":{"message":{"type":"string","maxLength":600},"question":{"type":"string","maxLength":300},"deferred":{"type":"array","maxItems":6,"items":{"type":"string","maxLength":200}},"changes":{"type":"array","maxItems":12,"items":{"type":"object","additionalProperties":false,"required":["type","values"],"properties":{"type":{"type":"string","enum":["form.update","route.rename","route.style","route.labels","variant.rename","variant.duplicate","section.add","section.update","marker.add","marker.update","circuit.laps","route.reverse","route.closeLoop","route.openLoop","route.finishAt","route.via","route.plan"]},"target":{"type":"string"},"values":{"type":"object","description":"Only the keys documented for this change type; never code or arbitrary engine commands.","maxProperties":16}}}}}}`)
