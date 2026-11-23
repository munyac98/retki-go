package routes

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"image"
	"image/color"
	"image/gif"
	"image/png"
	"strings"
	"testing"
)

func presentationFixture() map[string]any {
	return map[string]any{"version": 1, "enabled": true, "cursor": "cat", "speed": 8, "bpm": 128, "intensity": .2, "beatOffset": 0, "music": map[string]any{"videoId": "dQw4w9WgXcQ", "start": 30, "duration": 30}, "custom": nil}
}
func presentationPNG(t *testing.T) string {
	t.Helper()
	var output bytes.Buffer
	if err := png.Encode(&output, image.NewRGBA(image.Rect(0, 0, 16, 16))); err != nil {
		t.Fatal(err)
	}
	return "data:image/png;base64," + base64.StdEncoding.EncodeToString(output.Bytes())
}
func TestSavedPresentationValidation(t *testing.T) {
	good := presentationFixture()
	if !validPresentation(good) {
		t.Fatal("valid presentation rejected")
	}
	for _, test := range []struct {
		name, key string
		value     any
	}{{"unknown animal", "cursor", "https://evil.test/pet.svg"}, {"fast", "speed", 100}, {"BPM", "bpm", 1}, {"camera", "intensity", 9}, {"timestamp", "beatOffset", -1}, {"version", "version", 2}, {"unknown field", "script", "alert(1)"}, {"custom without image", "cursor", "custom"}, {"bad music", "music", map[string]any{"videoId": "https://youtube.com/watch?v=x", "start": 0, "duration": 30}}} {
		t.Run(test.name, func(t *testing.T) {
			value := presentationFixture()
			value[test.key] = test.value
			if validPresentation(value) {
				t.Fatal("invalid presentation accepted")
			}
		})
	}
	pngData := presentationPNG(t)
	good["cursor"] = "custom"
	good["custom"] = map[string]any{"image": pngData, "still": pngData, "size": 40, "offset": 3, "circle": true, "flip": false}
	if !validPresentation(good) {
		t.Fatal("custom PNG rejected")
	}
	for _, data := range []string{"https://evil.test/image.png", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/png;base64,eA=="} {
		value := presentationFixture()
		value["custom"] = map[string]any{"image": data, "still": pngData, "size": 28, "offset": -7}
		if validPresentation(value) {
			t.Fatal("unsafe or invalid custom image accepted")
		}
	}
	var output bytes.Buffer
	frame := image.NewPaletted(image.Rect(0, 0, 32, 32), color.Palette{color.Black, color.White})
	if err := gif.Encode(&output, frame, nil); err != nil {
		t.Fatal(err)
	}
	gifData := "data:image/gif;base64," + base64.StdEncoding.EncodeToString(output.Bytes())
	if !validPresentationImage(gifData, false) || validPresentationImage(gifData, true) {
		t.Fatal("GIF animation/still validation is incorrect")
	}
	if validPresentationImage("data:image/gif;base64,"+base64.StdEncoding.EncodeToString(make([]byte, 2<<20+1)), false) {
		t.Fatal("oversized image accepted")
	}
}
func TestPresentationSurvivesProjectionWithoutWeakeningGeometryLimits(t *testing.T) {
	var document map[string]any
	if err := json.Unmarshal([]byte(canonicalGraphFixture), &document); err != nil {
		t.Fatal(err)
	}
	settings := presentationFixture()
	settings["custom"] = map[string]any{"image": presentationPNG(t), "still": presentationPNG(t), "size": 28, "offset": -7, "circle": false, "flip": true}
	extensions := document["extensions"].(map[string]any)
	extensions["retki.presentation"] = settings
	raw, err := json.Marshal(document)
	if err != nil {
		t.Fatal(err)
	}
	projection, err := ProjectMapperDocument(raw, "road")
	if err != nil {
		t.Fatal(err)
	}
	var envelope RouteVariants
	if err = json.Unmarshal(projection.variants, &envelope); err != nil {
		t.Fatal(err)
	}
	var restored map[string]any
	if err = json.Unmarshal(envelope.MapperDocument, &restored); err != nil {
		t.Fatal(err)
	}
	actual, _ := json.Marshal(restored["extensions"].(map[string]any)["retki.presentation"])
	expected, _ := json.Marshal(settings)
	if !bytes.Equal(actual, expected) {
		t.Fatal("presentation settings or image changed during projection")
	}
	extensions["too.big"] = map[string]any{"values": strings.Repeat("x", 1<<20)}
	raw, _ = json.Marshal(document)
	if validMapperDocument(raw) {
		t.Fatal("presentation support weakened the existing geometry/string budget")
	}
}

func TestPresentationRepeatModes(t *testing.T) {
	for _, mode := range []string{"once", "loop"} {
		value := presentationFixture()
		value["repeat"] = mode
		if !validPresentation(value) {
			t.Fatalf("valid repeat mode %q rejected", mode)
		}
	}
	value := presentationFixture()
	value["repeat"] = "forever-ish"
	if validPresentation(value) {
		t.Fatal("unknown repeat mode was accepted")
	}
	if !validPresentation(presentationFixture()) {
		t.Fatal("older presentations without repeat must remain valid")
	}
}
