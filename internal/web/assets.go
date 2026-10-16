package web

import (
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"io/fs"
	"mime"
	"net/http"
	"path"
	"strconv"
	"strings"
	"time"

	"github.com/munyac98/retki-go/internal/web/pages"
)

//go:embed assets/*
var assetFiles embed.FS

func init() { pages.SetAssetVersion(assetVersion(assetFiles)) }

// assetVersion hashes every embedded asset, so the version changes whenever any of them does.
func assetVersion(files fs.FS) string {
	hash := sha256.New()
	_ = fs.WalkDir(files, ".", func(path string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() {
			return err
		}
		content, err := fs.ReadFile(files, path)
		if err != nil {
			return err
		}
		hash.Write([]byte(path))
		hash.Write(content)
		return nil
	})
	return hex.EncodeToString(hash.Sum(nil))[:12]
}

// Compress immutable text assets once at startup, avoiding repeated compression
// work on small instances. The existing file server handles all other requests.
var gzipAssets = func() map[string][]byte {
	result := map[string][]byte{}
	_ = fs.WalkDir(assetFiles, "assets", func(name string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() {
			return err
		}
		extension := path.Ext(name)
		if extension != ".js" && extension != ".css" && extension != ".svg" {
			return nil
		}
		data, err := assetFiles.ReadFile(name)
		if err != nil {
			return err
		}
		var output bytes.Buffer
		writer := gzip.NewWriter(&output)
		if _, err = writer.Write(data); err != nil {
			return err
		}
		if err = writer.Close(); err != nil {
			return err
		}
		if output.Len() < len(data) {
			result[name] = output.Bytes()
		}
		return nil
	})
	return result
}()

func serveGzipAsset(response http.ResponseWriter, request *http.Request) bool {
	data, ok := gzipAssets[strings.TrimPrefix(request.URL.Path, "/")]
	if !ok || (request.Method != http.MethodGet && request.Method != http.MethodHead) {
		return false
	}
	response.Header().Add("Vary", "Accept-Encoding")
	if !acceptsGzip(request.Header.Values("Accept-Encoding")) {
		return false
	}
	response.Header().Set("Content-Encoding", "gzip")
	response.Header().Set("Content-Type", mime.TypeByExtension(path.Ext(request.URL.Path)))
	http.ServeContent(response, request, path.Base(request.URL.Path), time.Time{}, bytes.NewReader(data))
	return true
}
func acceptsGzip(values []string) bool {
	explicit, wildcard := -1.0, 0.0
	for _, value := range strings.Split(strings.Join(values, ","), ",") {
		parts := strings.Split(value, ";")
		coding := strings.ToLower(strings.TrimSpace(parts[0]))
		quality := 1.0
		for _, parameter := range parts[1:] {
			key, value, ok := strings.Cut(parameter, "=")
			if ok && strings.EqualFold(strings.TrimSpace(key), "q") {
				var err error
				quality, err = strconv.ParseFloat(strings.TrimSpace(value), 64)
				if err != nil || !(quality >= 0 && quality <= 1) {
					quality = 0
				}
			}
		}
		if coding == "gzip" {
			if quality > explicit {
				explicit = quality
			}
		}
		if coding == "*" {
			wildcard = quality
		}
	}
	if explicit >= 0 {
		return explicit > 0
	}
	return wildcard > 0
}
