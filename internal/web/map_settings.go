package web

import (
	"errors"
	"net/http"

	"github.com/munyac98/retki-go/internal/mapsettings"
)

func (handlers authHandlers) getMapDefaults(response http.ResponseWriter, request *http.Request) {
	defaults, err := handlers.mapSettings.Get(request.Context())
	if err != nil {
		handlers.logError(request, "load map defaults", err)
		writeJSONError(response, http.StatusServiceUnavailable, "Map settings are temporarily unavailable. Try again shortly.")
		return
	}
	writeJSON(response, http.StatusOK, defaults)
}

func (handlers authHandlers) updateMapDefaults(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage map settings.")
		return
	}
	input, err := decodeJSONBody[mapsettings.Defaults](response, request, maxFormBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the map settings and try again.")
		return
	}
	defaults, err := handlers.mapSettings.Update(request.Context(), input, user.PlatformRole == "admin")
	if errors.Is(err, mapsettings.ErrForbidden) {
		writeJSONError(response, http.StatusForbidden, "Only administrators can change map settings.")
		return
	}
	if errors.Is(err, mapsettings.ErrInvalidInput) {
		writeJSONError(response, http.StatusUnprocessableEntity, "Check the map settings and try again.")
		return
	}
	if err != nil {
		handlers.logError(request, "update map defaults", err)
		writeJSONError(response, http.StatusServiceUnavailable, "Map settings are temporarily unavailable. Try again shortly.")
		return
	}
	writeJSON(response, http.StatusOK, defaults)
}
