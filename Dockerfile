FROM golang:1.27.4-alpine@sha256:70bd7ddea8b6cbe5d6943cde279d6b67feb10cc924fb9100d1d8757c1575b280 AS build

WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOMAXPROCS=2 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/retki ./cmd/retki && \
    CGO_ENABLED=0 GOMAXPROCS=2 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/retki-migrate ./cmd/migrate

FROM alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc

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
