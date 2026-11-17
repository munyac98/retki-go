// Package features defines deployment-controlled feature rollouts.
// Flags are public presentation settings, not authorization checks.
package features

// Flags defaults to all features disabled. Environment values are parsed at startup.
type Flags struct {
	MemeMode  bool `env:"MEME_MODE_ENABLED" envDefault:"false" json:"memeMode"`
	MemeMusic bool `env:"MEME_MUSIC_ENABLED" envDefault:"false" json:"memeMusic"`
	Surfaces  bool `env:"SURFACES_ENABLED" envDefault:"false" json:"surfaces"`
	Crits     bool `env:"CRITS_ENABLED" envDefault:"false" json:"crits"`
	Sections  bool `env:"ROUTE_SECTIONS_ENABLED" envDefault:"false" json:"sections"`
}
