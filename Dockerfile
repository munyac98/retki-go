FROM golang:1.26.5-alpine AS build

WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/retki ./cmd/retki && \
    CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/retki-migrate ./cmd/migrate

FROM alpine:3.22

RUN apk add --no-cache ca-certificates tzdata && \
    addgroup -S retki && adduser -S -G retki retki

WORKDIR /app
COPY --from=build /out/retki /app/retki
COPY --from=build /out/retki-migrate /app/retki-migrate

ENV APP_ENV=production \
    HTTP_ADDR=:3001

USER retki
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1:3001/api/health || exit 1

CMD ["/app/retki"]
