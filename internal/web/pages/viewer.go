package pages

import "context"

type viewerKey struct{}

// WithViewer marks the request as coming from a signed-in organizer, so shared layouts can adapt their navigation.
func WithViewer(ctx context.Context) context.Context {
	return context.WithValue(ctx, viewerKey{}, true)
}

func signedIn(ctx context.Context) bool {
	value, _ := ctx.Value(viewerKey{}).(bool)
	return value
}

type feedbackKey struct{}

func WithFeedback(ctx context.Context, message string) context.Context {
	return context.WithValue(ctx, feedbackKey{}, message)
}

func feedbackMessage(ctx context.Context) string {
	message, _ := ctx.Value(feedbackKey{}).(string)
	return message
}

type syncKey struct{}

func WithSyncEnabled(ctx context.Context) context.Context {
	return context.WithValue(ctx, syncKey{}, true)
}
func syncEnabled(ctx context.Context) bool { enabled, _ := ctx.Value(syncKey{}).(bool); return enabled }
