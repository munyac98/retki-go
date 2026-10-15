package web

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/munyac98/retki-go/internal/rides"
)

const maxScheduleJSONBytes = 32 << 10

func (handlers authHandlers) listSchedules(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage schedules.")
		return
	}
	schedules, err := handlers.rideService.ListSchedules(request.Context(), user.ID, chi.URLParam(request, "rideID"), user.PlatformRole == "admin")
	if err != nil {
		handlers.writeScheduleError(response, request, "list schedules", err)
		return
	}
	writeJSON(response, http.StatusOK, schedules)
}

func (handlers authHandlers) createSchedule(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage schedules.")
		return
	}
	input, err := decodeJSONBody[rides.ScheduleInput](response, request, maxScheduleJSONBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the schedule details and try again.")
		return
	}
	input.MeetupLatitude, input.MeetupLongitude = handlers.meetingCoordinates(request.Context(), input.MeetupAddress, input.MeetupLatitude, input.MeetupLongitude)
	schedule, err := handlers.rideService.CreateSchedule(request.Context(), user.ID, chi.URLParam(request, "rideID"), input, user.PlatformRole == "admin")
	if err != nil {
		handlers.writeScheduleError(response, request, "create schedule", err)
		return
	}
	writeJSON(response, http.StatusCreated, schedule)
}

func (handlers authHandlers) updateSchedule(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage schedules.")
		return
	}
	input, err := decodeJSONBody[rides.ScheduleInput](response, request, maxScheduleJSONBytes)
	if err != nil {
		writeJSONError(response, http.StatusBadRequest, "Check the schedule details and try again.")
		return
	}
	input.MeetupLatitude, input.MeetupLongitude = handlers.meetingCoordinates(request.Context(), input.MeetupAddress, input.MeetupLatitude, input.MeetupLongitude)
	schedule, err := handlers.rideService.UpdateSchedule(request.Context(), user.ID, chi.URLParam(request, "rideID"),
		chi.URLParam(request, "scheduleID"), input, user.PlatformRole == "admin")
	if err != nil {
		handlers.writeScheduleError(response, request, "update schedule", err)
		return
	}
	writeJSON(response, http.StatusOK, schedule)
}

func (handlers authHandlers) archiveSchedule(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		writeJSONError(response, http.StatusUnauthorized, "Sign in to manage schedules.")
		return
	}
	err := handlers.rideService.ArchiveSchedule(request.Context(), user.ID, chi.URLParam(request, "rideID"),
		chi.URLParam(request, "scheduleID"), user.PlatformRole == "admin")
	if err != nil {
		handlers.writeScheduleError(response, request, "archive schedule", err)
		return
	}
	response.WriteHeader(http.StatusNoContent)
}

func decodeJSONBody[T any](response http.ResponseWriter, request *http.Request, maxBytes int64) (T, error) {
	var zero T
	request.Body = http.MaxBytesReader(response, request.Body, maxBytes)
	decoder := json.NewDecoder(request.Body)
	decoder.DisallowUnknownFields()
	var input T
	if err := decoder.Decode(&input); err != nil {
		return zero, err
	}
	if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		return zero, errors.New("request body must contain one JSON value")
	}
	return input, nil
}

func (handlers authHandlers) writeScheduleError(response http.ResponseWriter, request *http.Request, operation string, err error) {
	if errors.Is(err, rides.ErrInvalidInput) {
		writeJSONError(response, http.StatusUnprocessableEntity, "Check the schedule details and try again.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		writeJSONError(response, http.StatusNotFound, "Ride or schedule not found.")
		return
	}
	handlers.logError(request, operation, err)
	writeJSONError(response, http.StatusServiceUnavailable, "Schedules are temporarily unavailable. Try again shortly.")
}

func writeJSON(response http.ResponseWriter, status int, value any) {
	response.Header().Set("Content-Type", "application/json; charset=utf-8")
	response.WriteHeader(status)
	_ = json.NewEncoder(response).Encode(value)
}
