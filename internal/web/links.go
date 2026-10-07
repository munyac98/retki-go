package web

import (
	"errors"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/rides"
)

const maxRideLinkJSONBytes = 16 << 10

func (handlers authHandlers) listRideLinks(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage ride links.")
		return
	}
	links, err := handlers.rideService.ListLinks(request.Context(), user.ID, chi.URLParam(request, "rideID"), user.PlatformRole == "admin")
	if err != nil {
		handlers.writeRideLinkError(response, request, "list ride links", err)
		return
	}
	writeJSON(response, http.StatusOK, links)
}

func (handlers authHandlers) createRideLink(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage ride links.")
		return
	}
	input, err := decodeJSONBody[rides.RideLinkInput](response, request, maxRideLinkJSONBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the link details and try again.")
		return
	}
	link, err := handlers.rideService.CreateLink(request.Context(), user.ID, chi.URLParam(request, "rideID"), input, user.PlatformRole == "admin")
	if err != nil {
		handlers.writeRideLinkError(response, request, "create ride link", err)
		return
	}
	writeJSON(response, http.StatusCreated, link)
}

func (handlers authHandlers) updateRideLink(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage ride links.")
		return
	}
	input, err := decodeJSONBody[rides.RideLinkInput](response, request, maxRideLinkJSONBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the link details and try again.")
		return
	}
	link, err := handlers.rideService.UpdateLink(request.Context(), user.ID, chi.URLParam(request, "rideID"),
		chi.URLParam(request, "linkID"), input, user.PlatformRole == "admin")
	if err != nil {
		handlers.writeRideLinkError(response, request, "update ride link", err)
		return
	}
	writeJSON(response, http.StatusOK, link)
}

func (handlers authHandlers) deleteRideLink(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage ride links.")
		return
	}
	err := handlers.rideService.DeleteLink(request.Context(), user.ID, chi.URLParam(request, "rideID"),
		chi.URLParam(request, "linkID"), user.PlatformRole == "admin")
	if err != nil {
		handlers.writeRideLinkError(response, request, "delete ride link", err)
		return
	}
	response.WriteHeader(http.StatusNoContent)
}

func (handlers authHandlers) writeRideLinkError(response http.ResponseWriter, request *http.Request, operation string, err error) {
	if errors.Is(err, rides.ErrInvalidInput) {
		writeJSONError(response, http.StatusUnprocessableEntity, "Check the link details and try again.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		writeJSONError(response, http.StatusNotFound, "Ride or link not found.")
		return
	}
	handlers.logError(request, operation, err)
	writeJSONError(response, http.StatusServiceUnavailable, "Ride links are temporarily unavailable. Try again shortly.")
}
