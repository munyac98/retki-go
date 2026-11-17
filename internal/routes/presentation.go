package routes

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"image"
	_ "image/gif"
	_ "image/png"
	"math"
	"regexp"
	"strings"
)

// Images are bounded separately; geometry retains its existing 1 MiB budget.
const MaxPresentationDocumentBytes = 4 << 20

func validPresentation(value any) bool {
	raw, err := json.Marshal(value)
	if err != nil {
		return false
	}
	var p struct {
		Version    int     `json:"version"`
		Enabled    bool    `json:"enabled"`
		Repeat     *string `json:"repeat"`
		Cursor     string  `json:"cursor"`
		Speed      float64 `json:"speed"`
		BPM        float64 `json:"bpm"`
		Intensity  float64 `json:"intensity"`
		BeatOffset float64 `json:"beatOffset"`
		Music      *struct {
			VideoID  string `json:"videoId"`
			Start    int    `json:"start"`
			Duration int    `json:"duration"`
		} `json:"music"`
		Custom *struct {
			Image  string  `json:"image"`
			Still  string  `json:"still"`
			Size   float64 `json:"size"`
			Offset float64 `json:"offset"`
			Circle bool    `json:"circle"`
			Flip   bool    `json:"flip"`
		} `json:"custom"`
	}
	decoder := json.NewDecoder(bytes.NewReader(raw))
	decoder.DisallowUnknownFields()
	if decoder.Decode(&p) != nil || p.Version != 1 || !boundedPresentation(p.Speed, .5, 16) || !boundedPresentation(p.BPM, 40, 240) || !boundedPresentation(p.Intensity, 0, .6) || !boundedPresentation(p.BeatOffset, 0, 120) {
		return false
	}
	if p.Repeat != nil && *p.Repeat != "once" && *p.Repeat != "loop" {
		return false
	}
	switch p.Cursor {
	case "dot", "cat", "duck", "snail", "dog", "cockatiel", "crab", "snake", "turtle", "panda", "chicken", "raccoon", "rat", "monkey":
	case "custom":
		if p.Custom == nil {
			return false
		}
	default:
		return false
	}
	if p.Music != nil && (!presentationVideoID.MatchString(p.Music.VideoID) || p.Music.Start < 0 || p.Music.Start > 86400 || p.Music.Duration < 5 || p.Music.Duration > 120) {
		return false
	}
	if p.Custom != nil && (!boundedPresentation(p.Custom.Size, 16, 64) || !boundedPresentation(p.Custom.Offset, -32, 32) || !validPresentationImage(p.Custom.Image, false) || !validPresentationImage(p.Custom.Still, true)) {
		return false
	}
	return true
}

var presentationVideoID = regexp.MustCompile(`^[A-Za-z0-9_-]{11}$`)

func boundedPresentation(value, min, max float64) bool {
	return !math.IsNaN(value) && !math.IsInf(value, 0) && value >= min && value <= max
}
func validPresentationImage(value string, still bool) bool {
	prefix := "data:image/png;base64,"
	format := "png"
	limit := 128 << 10
	if !still && strings.HasPrefix(value, "data:image/gif;base64,") {
		prefix = "data:image/gif;base64,"
		format = "gif"
		limit = 2 << 20
	}
	if !strings.HasPrefix(value, prefix) || len(value) > base64.StdEncoding.EncodedLen(limit)+len(prefix) {
		return false
	}
	data, err := base64.StdEncoding.Strict().DecodeString(strings.TrimPrefix(value, prefix))
	if err != nil || len(data) > limit {
		return false
	}
	config, decoded, err := image.DecodeConfig(bytes.NewReader(data))
	maxDimension := 128
	if format == "gif" {
		maxDimension = 2048
	}
	return err == nil && decoded == format && config.Width > 0 && config.Height > 0 && config.Width <= maxDimension && config.Height <= maxDimension
}
