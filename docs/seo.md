# Search visibility

Retki already serves `/robots.txt` and `/sitemap.xml`. With `APP_ENV=production`
and `PUBLIC_BASE_URL=https://retki.ca`, the sitemap lists `https://retki.ca/`.
It does not enumerate riders' shared routes. Public route pages have their own
titles, descriptions and canonical URLs; account pages and nonproduction
environments send `noindex`. The builder has WebApplication structured data.

## After the domain and HTTPS work

1. Open [Google Search Console](https://search.google.com/search-console) and
   add a **Domain property** for `retki.ca`.
2. Copy its generated verification TXT record into the authoritative DNS zone.
   If the domain uses DigitalOcean nameservers, add it in DigitalOcean DNS,
   even though AWS remains the registrar. Keep the verification record.
3. Verify ownership, then submit `https://retki.ca/sitemap.xml` under Sitemaps.
4. Use URL Inspection on `https://retki.ca/`, run the live test, check the rendered
   page and request indexing. The editor loads with JavaScript, so inspect the
   rendered result as well as its initial HTML.
5. Monitor Page indexing and Performance for actual results and errors.

These steps need the domain owner's Google account; the app does not submit
anything or add Google Analytics automatically. Sitemap submission helps
discovery but does not guarantee indexing or ranking.

Keep the custom domain stable, serve real error status codes, and check that
deployments do not accidentally enable development `noindex` settings. A sitemap
cannot fix DNS, certificate or availability failures. Useful descriptions and
actual rider recommendations matter more than adding metadata fields or
manufacturing pages for keywords.

Sources: [Search Console verification](https://support.google.com/webmasters/answer/9008080),
[sitemap submission](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap),
[JavaScript search guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics).
