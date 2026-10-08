package pages

var assetVersion string

// SetAssetVersion sets the content hash added to asset URLs, so browsers fetch new CSS and
// JavaScript as soon as a release changes them instead of reusing a cached copy.
func SetAssetVersion(version string) { assetVersion = version }

func asset(path string) string {
	if assetVersion == "" {
		return path
	}
	return path + "?v=" + assetVersion
}
