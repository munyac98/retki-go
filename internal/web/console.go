package web

import (
	"errors"
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/munyac98/retki-go/internal/auth"
	"github.com/munyac98/retki-go/internal/featureflags"
	"github.com/munyac98/retki-go/internal/rides"
	routelib "github.com/munyac98/retki-go/internal/routes"
	"github.com/munyac98/retki-go/internal/web/pages"
)

// Ride setup and route library share a console. Legacy tab names remain valid for redirects and form errors.
var consoleTabs = map[string]bool{"overview": true, "schedule": true, "routes": true, "settings": true}

func (handlers authHandlers) consoleTab(tab string) http.HandlerFunc {
	return func(response http.ResponseWriter, request *http.Request) {
		if tab == "schedule" || tab == "settings" {
			target := "/manage/rides/" + chi.URLParam(request, "rideID")
			if request.URL.RawQuery != "" {
				target += "?" + request.URL.RawQuery
			}
			if tab == "settings" {
				target += "#ride-details"
			} else if request.URL.Query().Get("edit_repeat") != "" {
				target += "#repeat-form"
			} else {
				target += "#upcoming-rides"
			}
			http.Redirect(response, request, target, http.StatusSeeOther)
			return
		}
		user := handlers.currentUser(request)
		if user == nil {
			http.Redirect(response, request, "/login", http.StatusSeeOther)
			return
		}
		view, ok := handlers.loadConsole(response, request, user, chi.URLParam(request, "rideID"), tab)
		if !ok {
			return
		}
		handlers.render(response, request, http.StatusOK, pages.Console(view))
	}
}

// renderConsoleError re-renders a console tab with a form error so the organizer stays where they were working.
func (handlers authHandlers) renderConsoleError(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, tab, message string) {
	view, ok := handlers.loadConsole(response, request, user, rideID, tab)
	if !ok {
		return
	}
	view.Error = message
	if request.PostForm != nil && strings.HasSuffix(request.URL.Path, "/dates") {
		input := rideDateFormValues(request)
		view.OneOffInput = &input
	}
	if request.PostForm != nil && strings.Contains(request.URL.Path, "/schedules") && !strings.HasSuffix(request.URL.Path, "/archive") {
		day, err := strconv.Atoi(request.FormValue("day_of_week"))
		if err != nil {
			day = -1
		}
		draft := rides.Schedule{
			Name: request.FormValue("name"), RouteID: request.FormValue("route_id"),
			DayOfWeek: day, StartTime: request.FormValue("start_time"),
			StartsOn: request.FormValue("starts_on"), EndsOn: request.FormValue("ends_on"),
			Timezone: request.FormValue("timezone"), MeetupName: request.FormValue("meetup_name"),
			MeetupAddress:  request.FormValue("meetup_address"),
			MeetupLatitude: formFloat(request, "meetup_latitude"), MeetupLongitude: formFloat(request, "meetup_longitude"),
			RideTypes: request.Form["ride_types"], DropPolicy: request.FormValue("drop_policy"), Notes: request.FormValue("notes"),
		}
		view.RepeatInput = &draft
	}
	if tab == "settings" {
		view.DetailsOpen = true
		if request.PostForm != nil {
			view.Ride.Name = request.FormValue("name")
			view.Ride.City = request.FormValue("city")
			view.Ride.Description = request.FormValue("description")
			view.Ride.Visibility = rides.Visibility(request.FormValue("visibility"))
		}
	}
	handlers.render(response, request, http.StatusUnprocessableEntity, pages.Console(view))
}

// loadConsole gathers everything the console needs for one ride. It writes the error response itself and returns false on failure.
func (handlers authHandlers) loadConsole(response http.ResponseWriter, request *http.Request, user *auth.User, rideID, tab string) (pages.ConsoleView, bool) {
	if !consoleTabs[tab] {
		handlers.notFound(response, request)
		return pages.ConsoleView{}, false
	}
	if tab == "schedule" || tab == "settings" {
		tab = "overview"
	}
	ctx, admin := request.Context(), user.IsPlatformAdmin()
	ride, err := handlers.rideService.GetForUser(ctx, user.ID, rideID, admin)
	if errors.Is(err, rides.ErrForbidden) || errors.Is(err, rides.ErrInvalidInput) {
		handlers.notFound(response, request)
		return pages.ConsoleView{}, false
	}
	if err != nil {
		handlers.logError(request, "load managed ride", err)
		handlers.unavailable(response, request, "The ride could not be loaded.")
		return pages.ConsoleView{}, false
	}
	view := pages.ConsoleView{
		Email: user.Email, Ride: ride, Tab: tab,
		CanDelete:           ride.Owner || admin,
		RouteBuilderEnabled: handlers.featureEnabled(request, featureflags.RouteBuilder),
		MapboxToken:         handlers.meetupSearchToken(),
	}
	if view.Rides, err = handlers.rideService.ListForUser(ctx, user.ID, admin); err != nil {
		handlers.logError(request, "list managed rides", err)
		handlers.unavailable(response, request, "Your rides could not be loaded.")
		return pages.ConsoleView{}, false
	}
	if tab == "overview" {
		if view.Dates, err = handlers.rideService.ListDates(ctx, user.ID, ride.ID, admin); err != nil {
			handlers.logError(request, "load ride dates", err)
			handlers.unavailable(response, request, "Ride dates could not be loaded.")
			return pages.ConsoleView{}, false
		}
		if view.Schedules, err = handlers.rideService.ListSchedules(ctx, user.ID, ride.ID, admin); err != nil {
			handlers.logError(request, "load ride schedules", err)
			handlers.unavailable(response, request, "The schedule could not be loaded.")
			return pages.ConsoleView{}, false
		}
		if id := request.URL.Query().Get("edit_repeat"); id != "" {
			for i := range view.Schedules {
				if view.Schedules[i].ID == id {
					view.EditingSchedule = &view.Schedules[i]
					break
				}
			}
			if view.EditingSchedule == nil {
				handlers.notFound(response, request)
				return pages.ConsoleView{}, false
			}
		}
	}
	if tab == "routes" {
		page, _ := strconv.Atoi(request.URL.Query().Get("page"))
		minimum, _ := strconv.Atoi(request.URL.Query().Get("min_km"))
		maximum, _ := strconv.Atoi(request.URL.Query().Get("max_km"))
		q := routelib.LibraryQuery{Search: request.URL.Query().Get("q"), Activity: request.URL.Query().Get("activity"), MinKM: minimum, MaxKM: maximum, Sort: request.URL.Query().Get("sort"), Page: page}
		view.RouteLibrary, err = handlers.routeService.ListLibrary(ctx, user.ID, ride.ID, admin, q)
		view.Routes = view.RouteLibrary.Routes
	} else if tab == "overview" {
		view.Routes, err = handlers.routeService.ListForRide(ctx, user.ID, ride.ID, admin)
	}
	if err != nil {
		handlers.logError(request, "load route library", err)
		handlers.unavailable(response, request, "Routes could not be loaded.")
		return pages.ConsoleView{}, false
	}

	if tab == "overview" {
		ids := make([]string, 0, len(view.Dates)+len(view.Schedules))
		for _, date := range view.Dates {
			ids = append(ids, date.RouteID)
		}
		for _, schedule := range view.Schedules {
			ids = append(ids, schedule.RouteID)
		}
		if request.PostForm != nil && uuid.Validate(request.FormValue("route_id")) == nil {
			ids = append(ids, request.FormValue("route_id"))
		}
		view.Routes, err = handlers.routeService.IncludeReferenced(ctx, user.ID, ride.ID, view.Routes, ids, admin)
		if err != nil {
			handlers.logError(request, "load assigned route names", err)
			handlers.unavailable(response, request, "Assigned routes could not be loaded.")
			return pages.ConsoleView{}, false
		}
	}

	return view, true
}

// createScheduleForm creates or updates a repeat from the console form.
func (handlers authHandlers) createScheduleForm(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.renderConsoleError(response, request, user, rideID, "schedule", "Check the repeat details and try again.")
		return
	}
	day, err := strconv.Atoi(request.FormValue("day_of_week"))
	if err != nil {
		handlers.renderConsoleError(response, request, user, rideID, "schedule", "Choose a day of the week.")
		return
	}
	input := rides.ScheduleInput{
		RouteID:         request.FormValue("route_id"),
		Name:            request.FormValue("name"),
		DayOfWeek:       day,
		WeeksOfMonth:    []int16{}, // every week of the month
		StartsOn:        request.FormValue("starts_on"),
		EndsOn:          request.FormValue("ends_on"),
		StartTime:       request.FormValue("start_time"),
		Timezone:        request.FormValue("timezone"),
		Active:          true,
		MeetupName:      request.FormValue("meetup_name"),
		MeetupAddress:   request.FormValue("meetup_address"),
		MeetupLatitude:  formFloat(request, "meetup_latitude"),
		MeetupLongitude: formFloat(request, "meetup_longitude"),
		RideTypes:       request.Form["ride_types"],
		DropPolicy:      request.FormValue("drop_policy"),
		Notes:           request.FormValue("notes"),
	}
	input.MeetupLatitude, input.MeetupLongitude = handlers.meetingCoordinates(request.Context(), input.MeetupAddress, input.MeetupLatitude, input.MeetupLongitude)
	if scheduleID := chi.URLParam(request, "scheduleID"); scheduleID != "" {
		schedules, loadErr := handlers.rideService.ListSchedules(request.Context(), user.ID, rideID, user.IsPlatformAdmin())
		if loadErr != nil {
			handlers.unavailable(response, request, "The repeat could not be loaded.")
			return
		}
		var existing *rides.Schedule
		for i := range schedules {
			if schedules[i].ID == scheduleID {
				existing = &schedules[i]
				break
			}
		}
		if existing == nil {
			handlers.notFound(response, request)
			return
		}
		input.WeeksOfMonth = existing.WeeksOfMonth
		input.Active = existing.Active
		input.DistanceKM, input.ElevationM = existing.DistanceKM, existing.ElevationM
		if !request.Form.Has("route_id") {
			input.RouteID = existing.RouteID
		}
		_, err = handlers.rideService.UpdateSchedule(request.Context(), user.ID, rideID, scheduleID, input, user.IsPlatformAdmin())
	} else {
		_, err = handlers.rideService.CreateSchedule(request.Context(), user.ID, rideID, input, user.IsPlatformAdmin())
	}
	if errors.Is(err, rides.ErrInvalidInput) {
		handlers.renderConsoleError(response, request, user, rideID, "schedule", "Enter a title, day and start time for the repeat.")
		return
	}
	if errors.Is(err, rides.ErrForbidden) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "save schedule", err)
		handlers.renderConsoleError(response, request, user, rideID, "schedule", "The repeat could not be saved. Try again shortly.")
		return
	}
	handlers.redirectSuccess(response, request, "/manage/rides/"+rideID+"#repeating-rides", "repeat-saved")
}

// archiveScheduleForm removes future inherited dates and preserves past/individually edited dates.
func (handlers authHandlers) archiveScheduleForm(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	rideID := chi.URLParam(request, "rideID")
	err := handlers.rideService.ArchiveSchedule(request.Context(), user.ID, rideID, chi.URLParam(request, "scheduleID"), user.IsPlatformAdmin())
	if errors.Is(err, rides.ErrForbidden) || errors.Is(err, rides.ErrInvalidInput) {
		handlers.notFound(response, request)
		return
	}
	if err != nil {
		handlers.logError(request, "archive schedule", err)
		handlers.renderConsoleError(response, request, user, rideID, "schedule", "The repeat could not be stopped. Try again shortly.")
		return
	}
	handlers.redirectSuccess(response, request, "/manage/rides/"+rideID+"#repeating-rides", "repeat-deleted")
}

// setDateStatus cancels or restores one date in a single click, keeping every other detail of the date.
func (handlers authHandlers) setDateStatus(status string) http.HandlerFunc {
	return func(response http.ResponseWriter, request *http.Request) {
		user := handlers.currentUser(request)
		if user == nil {
			http.Redirect(response, request, "/login", http.StatusSeeOther)
			return
		}
		rideID, dateID, admin := chi.URLParam(request, "rideID"), chi.URLParam(request, "dateID"), user.IsPlatformAdmin()
		date, err := handlers.rideService.GetDate(request.Context(), user.ID, rideID, dateID, admin)
		if errors.Is(err, rides.ErrForbidden) || errors.Is(err, rides.ErrInvalidInput) {
			handlers.notFound(response, request)
			return
		}
		if err != nil {
			handlers.logError(request, "load ride date", err)
			handlers.unavailable(response, request, "The ride date could not be loaded.")
			return
		}
		_, err = handlers.rideService.UpdateDate(request.Context(), user.ID, rideID, dateID, rides.DateInput{
			Date: date.Date.Format("2006-01-02"), Name: date.Name, StartTime: date.StartTime, Timezone: date.Timezone,
			Status: status, MeetupName: date.MeetupName, MeetupAddress: date.MeetupAddress,
			MeetupLatitude: date.MeetupLatitude, MeetupLongitude: date.MeetupLongitude, RideTypes: date.RideTypes,
			DropPolicy: date.DropPolicy, DistanceKM: date.DistanceKM, ElevationM: date.ElevationM, Notes: date.Notes,
		}, admin)
		if err != nil {
			handlers.logError(request, "update ride date status", err)
			handlers.renderConsoleError(response, request, user, rideID, "schedule", "The date could not be updated. Try again shortly.")
			return
		}
		back := "/manage/rides/" + rideID + "#upcoming-rides"
		if request.FormValue("from") == "overview" {
			back = "/manage/rides/" + rideID
		}
		code := "date-restored"
		if status == "cancelled" {
			code = "date-cancelled"
		}
		handlers.redirectSuccess(response, request, back, code)
	}
}

// formFloat and formInt read optional numeric form fields; blank or invalid values are treated as not provided.
func formFloat(request *http.Request, name string) *float64 {
	value, err := strconv.ParseFloat(strings.TrimSpace(request.FormValue(name)), 64)
	if err != nil || math.IsNaN(value) || math.IsInf(value, 0) {
		return nil
	}
	return &value
}

func formInt(request *http.Request, name string) *int {
	value, err := strconv.Atoi(strings.TrimSpace(request.FormValue(name)))
	if err != nil {
		return nil
	}
	return &value
}
