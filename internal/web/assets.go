package web

import (
	"crypto/sha256"
	"embed"
	"encoding/hex"
	"io/fs"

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
