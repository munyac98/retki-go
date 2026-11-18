// checkrelease is a bounded, read-only readiness and latency gate. Schedule it
// against a deployed URL to detect failures; it never authenticates or writes.
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"sort"
	"strings"
	"sync"
	"time"
)

func main() {
	base := flag.String("url", os.Getenv("PUBLIC_BASE_URL"), "Public origin; no credentials or query string")
	count := flag.Int("requests", 20, "Public discovery reads, 1–100")
	concurrency := flag.Int("concurrency", 4, "Concurrent reads, 1–8")
	limit := flag.Duration("max-p95", 750*time.Millisecond, "Maximum public-read p95")
	flag.Parse()
	origin, err := url.Parse(*base)
	if err != nil || origin.Host == "" || origin.User != nil || origin.RawQuery != "" || origin.Fragment != "" || origin.ForceQuery || (origin.Path != "" && origin.Path != "/") || (*count < 1 || *count > 100) || (*concurrency < 1 || *concurrency > 8) || *limit <= 0 {
		fmt.Fprintln(os.Stderr, "Provide a public origin and bounded request settings")
		os.Exit(2)
	}
	if origin.Scheme != "https" && !(origin.Scheme == "http" && (origin.Hostname() == "localhost" || origin.Hostname() == "127.0.0.1")) {
		fmt.Fprintln(os.Stderr, "HTTPS is required outside localhost")
		os.Exit(2)
	}
	*base = strings.TrimRight(*base, "/")
	client := &http.Client{Timeout: 10 * time.Second, CheckRedirect: func(_ *http.Request, _ []*http.Request) error { return http.ErrUseLastResponse }}
	fail := func(reason string) { fmt.Fprintln(os.Stderr, reason); os.Exit(1) }
	release := ""
	for _, path := range []string{"/api/health", "/api/ready"} {
		response, err := client.Get(*base + path)
		if err != nil {
			fail(path + ": unreachable")
		}
		var payload struct {
			OK      bool              `json:"ok"`
			Release string            `json:"release"`
			Checks  map[string]string `json:"checks"`
		}
		decodeErr := json.NewDecoder(io.LimitReader(response.Body, 8192)).Decode(&payload)
		response.Body.Close()
		if response.StatusCode != 200 || decodeErr != nil || !payload.OK {
			fail(path + ": unhealthy")
		}
		if path == "/api/ready" && payload.Checks["rateLimitStore"] != "ok" {
			fail("Rate-limit store is unavailable; protected actions are degraded")
		}
		if release != "" && payload.Release != release {
			fail("Release changed during readiness check")
		}
		release = payload.Release
	}
	if err := checkBuilderAssets(client, *base); err != nil {
		fail(err.Error())
	}
	jobs := make(chan int)
	durations := make(chan time.Duration, *count)
	var workers sync.WaitGroup
	for i := 0; i < *concurrency; i++ {
		workers.Add(1)
		go func() {
			defer workers.Done()
			for range jobs {
				start := time.Now()
				response, err := client.Get(*base + "/")
				if err != nil {
					durations <- -1
					continue
				}
				_, readErr := io.Copy(io.Discard, io.LimitReader(response.Body, 8<<20))
				response.Body.Close()
				if response.StatusCode != 200 || readErr != nil {
					durations <- -1
				} else {
					durations <- time.Since(start)
				}
			}
		}()
	}
	go func() {
		for i := 0; i < *count; i++ {
			jobs <- i
		}
		close(jobs)
		workers.Wait()
		close(durations)
	}()
	samples := make([]time.Duration, 0, *count)
	failures := 0
	for duration := range durations {
		if duration < 0 {
			failures++
		} else {
			samples = append(samples, duration)
		}
	}
	sort.Slice(samples, func(i, j int) bool { return samples[i] < samples[j] })
	if failures > 0 || len(samples) == 0 {
		fail("Public discovery returned failed requests")
	}
	p95 := samples[(len(samples)*95+99)/100-1]
	json.NewEncoder(os.Stdout).Encode(map[string]any{"release": release, "requests": *count, "concurrency": *concurrency, "p50Ms": samples[len(samples)/2].Milliseconds(), "p95Ms": p95.Milliseconds(), "failures": failures})
	if p95 > *limit {
		fail("Public read p95 exceeded the configured budget")
	}
}
