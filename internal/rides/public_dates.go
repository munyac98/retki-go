package rides

import (
	"encoding/base64"
	"regexp"
	"strings"
	"time"
)

const PublicDatePageSize = 6

var dateCursorID = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

type publicDateCursor struct{ Day, Clock, ID string }

func decodePublicDateCursor(value string) (publicDateCursor, error) {
	if len(value) > 128 {
		return publicDateCursor{}, ErrInvalidInput
	}
	raw, err := base64.RawURLEncoding.DecodeString(value)
	if err != nil {
		return publicDateCursor{}, ErrInvalidInput
	}
	parts := strings.Split(string(raw), "|")
	if len(parts) != 3 || !dateCursorID.MatchString(parts[2]) {
		return publicDateCursor{}, ErrInvalidInput
	}
	if _, err := time.Parse(time.DateOnly, parts[0]); err != nil {
		return publicDateCursor{}, ErrInvalidInput
	}
	if _, err := time.Parse("15:04:05.000000", parts[1]); err != nil {
		return publicDateCursor{}, ErrInvalidInput
	}
	return publicDateCursor{parts[0], parts[1], parts[2]}, nil
}
func encodePublicDateCursor(date RideDate) string {
	clock := date.publicStartTime
	if clock == "" {
		clock = date.StartTime + ":00.000000"
	}
	return base64.RawURLEncoding.EncodeToString([]byte(date.Date.Format(time.DateOnly) + "|" + clock + "|" + date.ID))
}
func validatePublicDateQuery(query PublicDateQuery) error {
	if query.DateID != "" && !dateCursorID.MatchString(query.DateID) {
		return ErrInvalidInput
	}
	if query.After != "" && query.Before != "" {
		return ErrInvalidInput
	}
	if query.Date != "" {
		if _, err := time.Parse(time.DateOnly, query.Date); err != nil {
			return ErrInvalidInput
		}
	}
	for _, value := range []string{query.After, query.Before} {
		if value != "" {
			if _, err := decodePublicDateCursor(value); err != nil {
				return err
			}
		}
	}
	return nil
}
