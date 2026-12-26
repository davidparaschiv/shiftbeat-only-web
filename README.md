# SHIFT Beat website

Static, responsive product website for https://shift-beat.com, hosted with GitHub Pages.

## Preview

Run `python3 -m http.server 8080` and open http://localhost:8080.

## Payments

The public installers are on download.html. The subscription requires a verified SHIFT Beat account. The noindex account page handles sign-in, email confirmation, desktop activation approval, subscription status and the return from Stripe. Only the authenticated account page requests monthly checkout. The backend selects the Stripe Price and authenticates the account. Browser storage contains the site session and a tab-specific pending request ID. Desktop activation tokens stay with the native app.

Before deploying, coordinate the backend and native activation changes and add https://shift-beat.com/account.html to the Supabase Auth redirect allowlist. See the backend NATIVE-ACTIVATION.md guide.

## Release download

The download button uses `https://github.com/davidparaschiv/shiftbeat-only-web/releases/latest/download/SHIFT-Beat-0.5.0.dmg`. Upload the installer as **SHIFT-Beat-0.5.0.dmg** on every release and publish it as the latest stable release. Create a release at https://github.com/davidparaschiv/shiftbeat-only-web/releases/new. See downloads/README.md.

## SEO

Server-rendered static HTML, page titles/descriptions, canonical URLs, Open Graph/Twitter sharing, SoftwareApplication structured data, robots.txt, sitemap.xml and llms.txt all describe SHIFT Beat. The canonical domain is shift-beat.com (CNAME).

The final public origin is **https://shift-beat.com**. HTTP and www variants redirect there through GitHub Pages, with HTTPS enforced. Home is canonical at `/`; Terms is canonical at `/terms.html`. Home links use `/` rather than the duplicate `/index.html` URL. `robots.txt` allows all public pages and rendering resources and declares the absolute sitemap URL. The XML sitemap uses the standard namespace and lists the four public pages (home, download, algorithm and Terms), with no anchors, external URLs, `lastmod`, `priority` or `changefreq`.

Run `python3 scripts/check_indexing.py` before publication. `deploy.sh` runs this check both on the source and the packaged site, and includes `robots.txt`, `sitemap.xml` and `CNAME` at the published root. Python 3 is required for these checks. After the GitHub Pages build completes, run `python3 scripts/check_indexing.py --live`: this checks GET and HEAD, exact release contents, HTTP 200, MIME types (`text/plain` for robots and `application/xml` for the sitemap), no blocking response headers, and HTTP/www redirects preserving page paths. Hosting response headers are controlled by GitHub Pages; no unsupported `_headers` or server configuration file is added.

Submit **https://shift-beat.com/sitemap.xml** in Google Search Console → the `shift-beat.com` property → Sitemaps. Submission remains pending: browser access timed out and authorized property access could not be verified. No Search Console submission or Google indexing result is claimed. These changes help discovery and indexing but do not guarantee indexing or ranking.

Official references: [Google robots.txt](https://developers.google.com/crawling/docs/robots-txt/create-robots-txt), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), and [canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls).

## Deployment

Commit the site, configure the domain in GitHub Pages and DNS, then run `./deploy.sh`. Pages must serve `gh-pages` at its root. The script publishes that branch; after the Pages build finishes, verify the release with `python3 scripts/check_indexing.py --live`.

## Billing form

The checkout request now sends `email` and `billing` (`first_name`, `last_name`, `address`, ISO `country`, Romanian `city_id` or external free-text `city`). The public backend catalogues are `get-countries` and `get-cities`. Deploy the matching backend migrations/functions and configure the EUR 25 monthly and EUR 200 yearly prices before publishing this form. The frontend does not set the billed amount or tax rate.

The billing form follows the original 680px purchase panel and green CTA, with a single-column layout on mobile. It shows the EUR 25 monthly or EUR 200 yearly price without country-specific tax calculations. Local visual QA used display fixtures at desktop, 390px and 320px; it did not contact Supabase or verify catalog loading/live checkout.

## SHIFT Beat yearly billing

The root purchase toggle defaults to monthly, sends `plan: "monthly"` or `"yearly"`, and is locked during checkout. Prices are €25/month or €200/year. The small yearly 33% off badge uses gray at 50% background opacity. Deploy the matching SHIFT Beat yearly billing/payment-log migrations and functions, with STRIPE_YEARLY_PRICE_ID and MOCK_STRIPE_YEARLY_PRICE_ID, before publishing. Backend selects prices and taxes; no Stripe secret is exposed in this website.

For deployment compatibility, yearly checkout requires `plan: "yearly"` in the response before navigating to Stripe. An older monthly-only backend cannot silently charge the monthly price for a yearly selection.
