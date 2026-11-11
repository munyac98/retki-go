FROM golang:1.27.4-alpine@sha256:0a5f7fe796599ff487605987432e7619ae45beeb2fba4c2ce0b907879932aebf AS build

WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOMAXPROCS=2 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/retki ./cmd/retki && \
    CGO_ENABLED=0 GOMAXPROCS=2 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/retki-migrate ./cmd/migrate

FROM alpine:3.24@sha256:be2656061b536c1883c4034790e21d0a09c5aaaf51968b89368a3c0371ea2c9a

RUN apk add --no-cache ca-certificates tzdata && \
    addgroup -S retki && adduser -S -G retki retki

WORKDIR /app
COPY --from=build /out/retki /app/retki
COPY --from=build /out/retki-migrate /app/retki-migrate
COPY deploy/healthcheck.sh /app/healthcheck.sh

ENV APP_ENV=production \
    HTTP_ADDR=:3001

USER retki
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD ["/bin/sh", "/app/healthcheck.sh"]

CMD ["/app/retki"]
