package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"log/slog"
	"os"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/munyac98/retki-go/internal/legacyimport"
)

const applyConfirmation = "IMPORT_LEGACY_DATA"

func main() {
	apply := flag.Bool("apply", false, "commit the import; the default is a transactionally validated dry run")
	allowLossy := flag.Bool("allow-lossy", false, "permit explicitly reported unsupported route records to be skipped")
	confirmation := flag.String("confirm", "", "required confirmation phrase when --apply is used")
	timeout := flag.Duration("timeout", 30*time.Minute, "maximum import duration")
	flag.Parse()

	logger := slog.New(slog.NewJSONHandler(os.Stdout, nil)).With("service", "retki-legacy-import")
	if *timeout <= 0 {
		logger.Error("invalid timeout")
		os.Exit(2)
	}
	if *apply && *confirmation != applyConfirmation {
		logger.Error("apply confirmation missing", "required", applyConfirmation)
		os.Exit(2)
	}
	if *allowLossy && !*apply {
		logger.Error("--allow-lossy is only valid with --apply")
		os.Exit(2)
	}

	sourceURL := strings.TrimSpace(os.Getenv("LEGACY_DATABASE_URL"))
	targetURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))
	if sourceURL == "" || targetURL == "" {
		logger.Error("LEGACY_DATABASE_URL and DATABASE_URL are required")
		os.Exit(2)
	}
	if sourceURL == targetURL {
		logger.Error("legacy and target database URLs must be different")
		os.Exit(2)
	}

	ctx, cancel := context.WithTimeout(context.Background(), *timeout)
	defer cancel()
	source, err := openPool(ctx, sourceURL)
	if err != nil {
		logger.Error("open legacy database", "error", err)
		os.Exit(1)
	}
	defer source.Close()
	target, err := openPool(ctx, targetURL)
	if err != nil {
		logger.Error("open target database", "error", err)
		os.Exit(1)
	}
	defer target.Close()

	summary, err := legacyimport.Run(ctx, source, target, legacyimport.Options{
		Apply:             *apply,
		AllowLossy:        *allowLossy,
		SourceFingerprint: legacyimport.Fingerprint(sourceURL),
	})
	if err != nil {
		logger.Error("legacy import failed", "error", err, "dryRun", !*apply)
		if errors.Is(err, legacyimport.ErrLossyImport) {
			logger.Error("run without --apply to inspect counts, then fix the source or use --allow-lossy intentionally")
		}
		os.Exit(1)
	}
	encoded, err := json.MarshalIndent(summary, "", "  ")
	if err != nil {
		logger.Error("encode summary", "error", err)
		os.Exit(1)
	}
	mode := "dry run; transaction rolled back"
	if *apply {
		mode = "applied"
	}
	fmt.Printf("Legacy import %s\n%s\n", mode, encoded)
}

func openPool(ctx context.Context, databaseURL string) (*pgxpool.Pool, error) {
	config, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return nil, err
	}
	config.MaxConns = 2
	config.MinConns = 0
	pool, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		return nil, err
	}
	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, err
	}
	return pool, nil
}
