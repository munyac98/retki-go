package main

import (
	"context"
	"flag"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/munyac98/retki-go/internal/geocoding"
)

const applyConfirmation = "BACKFILL_MEETING_COORDINATES"

type candidate struct {
	table   string
	id      string
	address string
}

func main() {
	apply := flag.Bool("apply", false, "geocode and save missing coordinates; the default only reports the candidate count")
	confirmation := flag.String("confirm", "", "required confirmation phrase when --apply is used")
	limit := flag.Int("limit", 500, "maximum rows to inspect in one run")
	timeout := flag.Duration("timeout", 10*time.Minute, "maximum command duration")
	flag.Parse()
	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil)).With("service", "retki-coordinate-backfill")
	if *limit < 1 || *limit > 10_000 || *timeout <= 0 || (*apply && *confirmation != applyConfirmation) {
		logger.Error("invalid arguments", "requiredConfirmation", applyConfirmation)
		os.Exit(2)
	}
	databaseURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	token := strings.TrimSpace(os.Getenv("MAPBOX_GEOCODING_TOKEN"))
	if token == "" {
		token = strings.TrimSpace(os.Getenv("MAPBOX_ROUTING_TOKEN"))
	}
	if databaseURL == "" || (*apply && token == "") {
		logger.Error("DATABASE_URL is required; applying also requires MAPBOX_GEOCODING_TOKEN or MAPBOX_ROUTING_TOKEN")
		os.Exit(2)
	}
	ctx, cancel := context.WithTimeout(context.Background(), *timeout)
	defer cancel()
	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		logger.Error("open database", "error", err)
		os.Exit(1)
	}
	defer pool.Close()
	candidates, err := loadCandidates(ctx, pool, *limit)
	if err != nil {
		logger.Error("load candidates", "error", err)
		os.Exit(1)
	}
	if !*apply {
		fmt.Printf("%d meeting points need coordinates (limited to %d). Re-run with --apply --confirm %s.\n", len(candidates), *limit, applyConfirmation)
		return
	}
	endpoint := strings.TrimSpace(os.Getenv("MAPBOX_GEOCODING_URL"))
	if endpoint == "" {
		endpoint = "https://api.mapbox.com/search/geocode/v6/forward"
	}
	requestTimeout := 3 * time.Second
	if raw := strings.TrimSpace(os.Getenv("GEOCODING_TIMEOUT")); raw != "" {
		if parsed, parseErr := time.ParseDuration(raw); parseErr == nil && parsed > 0 {
			requestTimeout = parsed
		}
	}
	geocoder := geocoding.NewMapbox(endpoint, token, &http.Client{Timeout: requestTimeout})
	updated, skipped := 0, 0
	for _, item := range candidates {
		coordinates, lookupErr := geocoder.Lookup(ctx, item.address)
		if lookupErr != nil {
			skipped++
			logger.Warn("address skipped", "table", item.table, "id", item.id, "error", lookupErr)
			continue
		}
		command, updateErr := pool.Exec(ctx, "UPDATE "+item.table+" SET meetup_latitude = $2, meetup_longitude = $3, updated_at = now() WHERE id = $1::uuid AND meetup_latitude IS NULL AND meetup_longitude IS NULL", item.id, coordinates.Latitude, coordinates.Longitude)
		if updateErr != nil {
			logger.Error("update coordinates", "table", item.table, "id", item.id, "error", updateErr)
			os.Exit(1)
		}
		updated += int(command.RowsAffected())
	}
	fmt.Printf("Coordinate backfill complete: %s updated, %s skipped.\n", strconv.Itoa(updated), strconv.Itoa(skipped))
}

func loadCandidates(ctx context.Context, pool *pgxpool.Pool, limit int) ([]candidate, error) {
	rows, err := pool.Query(ctx, `
		SELECT source_table, id::text, meetup_address FROM (
			SELECT 'ride_dates' AS source_table, id, meetup_address, updated_at
			FROM ride_dates WHERE deleted_at IS NULL AND meetup_address <> ''
			  AND meetup_latitude IS NULL AND meetup_longitude IS NULL
			UNION ALL
			SELECT 'ride_schedules' AS source_table, id, meetup_address, updated_at
			FROM ride_schedules WHERE deleted_at IS NULL AND meetup_address <> ''
			  AND meetup_latitude IS NULL AND meetup_longitude IS NULL
		) candidates
		ORDER BY updated_at, id
		LIMIT $1
	`, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := make([]candidate, 0)
	for rows.Next() {
		var item candidate
		if err := rows.Scan(&item.table, &item.id, &item.address); err != nil {
			return nil, err
		}
		result = append(result, item)
	}
	return result, rows.Err()
}
