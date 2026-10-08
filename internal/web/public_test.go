package web

import "testing"

func TestOptionalFloat(t *testing.T) {
	if value, err := optionalFloat(""); err != nil || value != nil {
		t.Fatalf("optionalFloat(empty) = %v, %v", value, err)
	}
	value, err := optionalFloat("43.25")
	if err != nil || value == nil || *value != 43.25 {
		t.Fatalf("optionalFloat(valid) = %v, %v", value, err)
	}
	if _, err := optionalFloat("Hamilton"); err == nil {
		t.Fatal("optionalFloat(invalid) error = nil")
	}
}

func TestQueryDays(t *testing.T) {
	days, err := queryDays([]string{"0", "6"})
	if err != nil || len(days) != 2 || days[0] != 0 || days[1] != 6 {
		t.Fatalf("queryDays() = %v, %v", days, err)
	}
	if _, err := queryDays([]string{"Wednesday"}); err == nil {
		t.Fatal("queryDays(invalid) error = nil")
	}
}
