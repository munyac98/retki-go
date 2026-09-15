package web

import (
	"errors"
	"net/http"
	"strings"

	"github.com/munyac98/retki-go/internal/feedback"
	"github.com/munyac98/retki-go/internal/web/pages"
)

func (handlers authHandlers) feedbackPage(response http.ResponseWriter, request *http.Request) {
	email := ""
	if user := handlers.currentUser(request); user != nil {
		email = user.Email
	}
	pagePath := request.URL.Query().Get("from")
	if !strings.HasPrefix(pagePath, "/") {
		pagePath = ""
	}
	handlers.render(response, request, http.StatusOK, pages.FeedbackForm(feedback.Input{Email: email, PagePath: pagePath}, request.URL.Query().Get("sent") == "1", ""))
}

func (handlers authHandlers) submitFeedback(response http.ResponseWriter, request *http.Request) {
	request.Body = http.MaxBytesReader(response, request.Body, maxFormBytes)
	if err := request.ParseForm(); err != nil {
		handlers.render(response, request, http.StatusBadRequest, pages.FeedbackForm(feedback.Input{}, false, "Check the feedback and try again."))
		return
	}
	if request.FormValue("website") != "" {
		http.Redirect(response, request, "/feedback?sent=1", http.StatusSeeOther)
		return
	}
	userID := ""
	if user := handlers.currentUser(request); user != nil {
		userID = user.ID
	}
	limitID := userID
	if limitID == "" {
		limitID = handlers.clientIdentifier(request)
	}
	allowed, retryAfter, limitErr := handlers.allow(request,
		limitCheck{scope: "feedback:submitter", identifier: limitID, policy: feedbackPolicy},
	)
	if limitErr != nil {
		handlers.logError(request, "check feedback rate limit", limitErr)
		handlers.render(response, request, http.StatusServiceUnavailable,
			pages.FeedbackForm(feedback.Input{}, false, "Feedback is temporarily unavailable. Try again shortly."))
		return
	}
	if !allowed {
		setRetryAfter(response, retryAfter)
		handlers.render(response, request, http.StatusTooManyRequests,
			pages.FeedbackForm(feedback.Input{}, false, "Several messages were already sent. Try again later."))
		return
	}
	input := feedback.Input{
		UserID: userID, Email: request.FormValue("email"), Category: request.FormValue("category"),
		Body: request.FormValue("message"), PagePath: request.FormValue("page_path"), Website: request.FormValue("website"),
	}
	err := handlers.feedback.Submit(request.Context(), input)
	if errors.Is(err, feedback.ErrInvalidInput) {
		handlers.render(response, request, http.StatusUnprocessableEntity,
			pages.FeedbackForm(input, false, "Write at least 10 characters and check the optional email."))
		return
	}
	if err != nil {
		handlers.logError(request, "save feedback", err)
		handlers.render(response, request, http.StatusServiceUnavailable,
			pages.FeedbackForm(input, false, "Feedback could not be saved. Try again shortly."))
		return
	}
	http.Redirect(response, request, "/feedback?sent=1", http.StatusSeeOther)
}

func (handlers authHandlers) feedbackInbox(response http.ResponseWriter, request *http.Request) {
	user := handlers.currentUser(request)
	if user == nil {
		http.Redirect(response, request, "/login", http.StatusSeeOther)
		return
	}
	if user.PlatformRole != "admin" {
		http.NotFound(response, request)
		return
	}
	messages, err := handlers.feedback.List(request.Context(), 100)
	if err != nil {
		handlers.logError(request, "list feedback", err)
		http.Error(response, "Feedback could not be loaded.", http.StatusServiceUnavailable)
		return
	}
	handlers.render(response, request, http.StatusOK, pages.FeedbackInbox(messages))
}
