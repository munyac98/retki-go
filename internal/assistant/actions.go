package assistant

import "encoding/json"

// Context is a compact description of editable state, never route geometry or credentials.
type Context struct {
	NextWeekdays map[string]string `json:"nextWeekdays,omitempty"`
	City         string            `json:"city,omitempty"`
	Scope        string            `json:"scope"`
	Ride         string            `json:"ride"`
	Today        string            `json:"today"`
	Timezone     string            `json:"timezone"`
	Forms        []Form            `json:"forms,omitempty"`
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
