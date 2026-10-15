package places

import (
	"context"
	"errors"
	"math"
	"testing"
)

type storeStub struct {
	filter Filter
	page   Page
	err    error
}

func (stub *storeStub) ListPublic(_ context.Context, filter Filter) (Page, error) {
	stub.filter = filter
	return stub.page, stub.err
}

func TestListPublicNormalizesFilter(t *testing.T) {
	store := &storeStub{page: Page{Total: 2}}
	service := NewService(store)

	page, err := service.ListPublic(context.Background(), Filter{
		Query: `  100%_Hamilton  `,
		Categories: []Category{
			CategoryCafe,
			CategoryCafe,
			CategoryBikeShop,
		},
		Limit: 200,
	})
	if err != nil {
		t.Fatalf("ListPublic() error = %v", err)
	}
	if page.Total != 2 {
		t.Fatalf("page.Total = %d, want 2", page.Total)
	}
	if store.filter.Query != `100\%\_Hamilton` || store.filter.Limit != 30 {
		t.Fatalf("normalized filter = %#v", store.filter)
	}
	if len(store.filter.Categories) != 2 || store.filter.Categories[0] != CategoryCafe || store.filter.Categories[1] != CategoryBikeShop {
		t.Fatalf("categories = %#v, want unique categories in request order", store.filter.Categories)
	}
}

func TestListPublicRejectsInvalidFilters(t *testing.T) {
	service := NewService(&storeStub{})
	tests := map[string]Filter{
		"unknown category":  {Categories: []Category{"restaurant"}},
		"negative offset":   {Offset: -1},
		"excessive offset":  {Offset: 10_001},
		"long query":        {Query: string(make([]byte, 101))},
		"NaN latitude":      {Latitude: floatPointer(math.NaN()), Longitude: floatPointer(-79)},
		"radius below five": {Latitude: floatPointer(43), Longitude: floatPointer(-79), RadiusKM: 1},
		"infinite radius":   {Latitude: floatPointer(43), Longitude: floatPointer(-79), RadiusKM: math.Inf(1)},
		"tiny radius":       {Latitude: floatPointer(43), Longitude: floatPointer(-79), RadiusKM: 4},
	}
	for name, filter := range tests {
		t.Run(name, func(t *testing.T) {
			_, err := service.ListPublic(context.Background(), filter)
			if !errors.Is(err, ErrInvalidFilter) {
				t.Fatalf("ListPublic() error = %v, want ErrInvalidFilter", err)
			}
		})
	}
}

func TestListPublicDefaultsLocationRadius(t *testing.T) {
	store := &storeStub{}
	service := NewService(store)
	latitude, longitude := 43.25, -79.87
	if _, err := service.ListPublic(context.Background(), Filter{Latitude: &latitude, Longitude: &longitude}); err != nil {
		t.Fatalf("ListPublic() error = %v", err)
	}
	if store.filter.RadiusKM != 25 {
		t.Fatalf("RadiusKM = %v, want 25", store.filter.RadiusKM)
	}
}

func floatPointer(value float64) *float64 { return &value }

func TestParseCategory(t *testing.T) {
	category, valid := ParseCategory(" bike_shop ")
	if !valid || category != CategoryBikeShop {
		t.Fatalf("ParseCategory() = %q, %t", category, valid)
	}
	if _, valid := ParseCategory("restaurant"); valid {
		t.Fatal("ParseCategory() accepted an unsupported category")
	}
}
