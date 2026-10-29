FROM golang:1.26.10-alpine@sha256:a2012b4a1d1f9f7e9f44e0d39b805a901e856b1dd80b4e6ee4338db547050308 AS build

WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOMAXPROCS=2 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/retki ./cmd/retki && \
    CGO_ENABLED=0 GOMAXPROCS=2 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/retki-migrate ./cmd/migrate

FROM alpine:3.22@sha256:5291449c3df73caf6ed85e649dec1b9e818b39a5d8c871e97afc13e9cd5e8fa8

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
    CMD wget -q -O /dev/null "http://127.0.0.1:${HTTP_ADDR##*:}/api/health" || exit 1

CMD ["/app/retki"]
