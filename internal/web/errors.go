package web

import (
	"net/http"
	"strings"

	"github.com/munyac98/retki-go/internal/web/pages"
)

const (
	notFoundMessage     = "This ride, route, or date may have been archived, or the link may be wrong."
	badLinkHeading      = "This link isn't valid"
	searchFailedHeading = "Search couldn't be completed"
)

// notFound renders the styled 404 page in the layout that matches the request's area of the site.
func (handlers authHandlers) notFound(response http.ResponseWriter, request *http.Request) {
	handlers.renderError(response, request, http.StatusNotFound, "Page not found", notFoundMessage)
}

// unavailable renders a load failure with its user-facing message.
func (handlers authHandlers) unavailable(response http.ResponseWriter, request *http.Request, message string) {
	handlers.renderError(response, request, http.StatusServiceUnavailable, "Something went wrong", message)
}

// badRequest renders a rejected link or search with its heading and user-facing message.
func (handlers authHandlers) badRequest(response http.ResponseWriter, request *http.Request, heading, message string) {
	handlers.renderError(response, request, http.StatusBadRequest, heading, message)
}

func (handlers authHandlers) renderError(response http.ResponseWriter, request *http.Request, status int, heading, message string) {
	handlers.render(response, request, status, pages.ErrorPage(pages.ErrorView{
		Status:     status,
		Heading:    heading,
		Message:    message,
		Management: strings.HasPrefix(request.URL.Path, "/manage"),
	}))
}
