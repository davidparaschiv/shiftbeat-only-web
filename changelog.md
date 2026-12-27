## 2026-12-27 — Country and city at signup

- Collect the country and free-text city once on the registration form. Keep sign-in and checkout free of additional inputs. Explain payment processing near Subscribe and update Terms and Data privacy.
- Checked layout at 320, 375, 390 and 1280 pixels in local Chrome with simulated responses. Verified registration and checkout payloads, JavaScript syntax and whitespace. No provider calls or deployment.

## 2026-12-27 — Optional advertising measurement

- Allow signed-in visitors who opt in to load the Pixel on Home and Download. Keep the account page and sensitive URLs excluded.
- Added responsive opt-in controls for the homepage and download page, including a way to change the decision. Updated the privacy notice and site summary.
- Load the Pixel asynchronously after consent on public landing pages only. Account pages keep their existing content security policy and send optional attribution to SHIFT Beat during signup and checkout. Shared download links stay clean.
- Reviewed mobile portrait, landscape and desktop layouts in local Chrome with simulated configuration. Checked JavaScript and deployment script syntax, indexing and whitespace. No new tests or live provider requests.

## 2026-12-25 — Accounts and desktop activation

- Show a cancellation notice once. Only a successful Checkout return starts payment confirmation polling. An existing subscription triggers an account check and allows a fresh duplicate check through Stripe. Reproduced the stale notice and verified the retry, confirmation and account flows in Chrome with simulated responses. Local indexing and JavaScript syntax checks passed.
- Added responsive registration, sign-in, email verification, resend, sign-out, session renewal, subscription status and browser approval of desktop activation. The account page is excluded from indexing and included in the deployment file list.
- Kept downloads public and moved €25 monthly checkout behind verified sign-in. Stripe returns refresh the server status. Updated Terms, structured pricing, descriptions and llms.txt. Removed trial promotion and the public management button.
- Checked the mobile and desktop layouts in local Chrome, including 320px width. Verified the account flow in Chrome using mocked responses. Local indexing checks passed. No live provider requests or deployment.

## 2026-12-20 — Trial and transition preview

- Added a playable ten-second Loop Build demo with synchronized seeking, cover art and the match score.
- Added direct Mac downloads, a phone dialog with email, share and copy actions, and trial information on the first screen.
- Made the app gallery interactive and clarified Mac compatibility, GPU acceleration and local audio processing.
- Count production visits and download clicks only on the SHIFT Beat domain.

## 2026-12-17 — Homepage visit counter

- Added a background visit request after the homepage loads. The response is ignored and the page displays no visit or error message.

## 2026-12-07 — Paid subscription messaging

- Clarified that SHIFT Beat requires a paid subscription and removed the separate product promotion and legacy route.

## 2026-11-26

- Simplified only the root SHIFT Beat subscription form to email; monthly/yearly switch, prices, centered panel, subscription messages and management/download links are preserved. Stripe collects full name, address, country and city. Removed form catalog loading and billing fields; checkout sends email/plan only, while controls stay locked during the request. Updated Terms and versioned app.js.
- Local Chrome/WebKit checks passed at 320/390/1440px for email validation, yearly payload, disabled controls, error recovery and no overflow. Indexing, JavaScript syntax and whitespace checks passed. No country/city-loading tests added, no provider requests or hosted integration suite run. The owner authorized publication after successful SHIFT Beat backend sync; hosted integration tests remain unrun.

## 2026-11-23

- Centered the SHIFT Beat Download section from its heading through the download button, including the plan switch, pricing, billing panel and subscription-management row. Kept form and download-button contents aligned as before.
- Validation: Chrome/WebKit at 320/390/1440px confirmed centered direct elements, preserved internal alignment and no horizontal overflow. Indexing and whitespace checks passed.

## 2026-11-19

- Added SHIFT Beat monthly/yearly selection: €25/month by default, €200/year with a small gray 33% off badge. Checkout sends only the plan and locks the switch while opening. Updated Terms and crawler pricing information. Yearly checkout also requires the backend to confirm the yearly plan, preventing an older monthly-only deployment from opening a monthly checkout for a yearly selection.
- Validation: JavaScript syntax, indexing and whitespace checks passed; local browser checks at 1440px, 390px and 320px confirmed default/changed pricing, badge visibility, no horizontal overflow, selected plan payload and disabled switch during checkout. Browser requests used local display fixtures and did not contact Supabase.

## 2026-11-16

- Show the agreed existing-subscription message for `?payment=already-active`, using the same purchase status area and success styling as payment confirmation. Existing Manage subscription link is retained.
- Validation: JavaScript syntax, payment-result display checks and indexing validation passed.

## 2026-11-15

- Publishing now archives committed public files.

## 2026-11-08

- Expanded the supported audio input list to MP3, AIF/AIFF, FLAC, WAV, and AAC in the visible feature list, SoftwareApplication structured data and llms.txt. Export formats, layout and styles are unchanged.
- Checks: local indexing validation, structured-data JSON parsing, input-list consistency and whitespace checks passed. Reviewed native Scripts/build.py and Package.swift packaging dependencies: no app/DMG changes required.

## 2026-11-06

- Audited GitHub Pages domain/HTTPS: HTTP and www variants redirect to https://shift-beat.com; Pages serves gh-pages at the root. Preserved the existing permissive robots.txt and per-page canonicals; formatted the two-page standard XML sitemap without invented dates or optional settings. Terms home links now use the canonical root URL. No design or visible copy changes.
- Added an indexing validator for robots rules, sitemap/page/canonical consistency and optional live GET/HEAD checks, MIME types, release contents and path-preserving redirects. Deployment validates both source and packaged indexing files and includes them at the published root.
- Documented Google guidance, verification commands and pending Search Console submission: browser access timed out, so authorized property access could not be confirmed. Native Scripts/build.py and Package.swift packaging reviewed: no app/DMG updates required.
- Verification: source and deployment-package indexing checks, shell syntax and whitespace checks passed. After Pages publication, live GET/HEAD passed for both pages, robots.txt (200 text/plain) and sitemap.xml (200 application/xml), matching release bytes; HTTP/www redirects preserve both home and Terms paths. The first live check saw the prior sitemap while the Pages build was still running; the final check passed after publication. No Search Console submission was performed.

## 2026-11-04

- Corrected setup documentation: Stripe charges EUR 25 without Tax Rate IDs; fiscal Romanian VAT is calculated by the backend. No website UI or payment endpoint changed. Documentation/whitespace checks passed; native packaging needs no update.

- Restyled billing to match the original purchase panel: shared 680px width, quiet charcoal fields, aligned labels and the original solid green subscribe button. Removed the extra price summary, decorative heading and Romanian VAT breakdown from the form.
- Verified the form visually at desktop, 390px and 320px widths using local display fixtures only: single-column mobile layout, aligned fields, no horizontal overflow, Romanian city select/external city text field. No Supabase request or catalog-loading test was run. JavaScript syntax, HTML label/ID and whitespace checks passed. Native build/packaging review: no updates required.

- Corrected the final requested price from EUR 35 to EUR 25 across the billing form, Romanian VAT breakdown (20.66 + 4.34), SEO, crawler summary, Terms and documentation. Checks: JavaScript syntax, pricing consistency and whitespace checks passed; no deployment or live payment test. Reviewed native build/packaging: no changes needed.

- Added an aligned billing form in the existing dark cyan/green style, with two desktop columns and a single-column mobile layout. Collects first/last name, email, address and country; Romania uses a city dropdown, other countries use free-text city.
- Connected the public country/city catalogs with loading/error feedback and retry, and extended the existing checkout request with billing details. No catalog rate limiting or loading tests were added.
- Updated pricing, structured SEO data, crawler summary, documentation and Terms to EUR 35 final per month: Romanian 21% VAT included (28.93 + 6.07); no VAT for other countries. The existing subscription management link remains.
- Checks: JavaScript syntax and whitespace checks passed; local form label/ID, asset and structured-data checks passed. Browser/mobile visual verification and live checkout remain unverified; nothing was deployed. The matching backend must be configured/deployed by the owner before publishing this form.
- Reviewed the native app Scripts/build.py and packaging dependencies; no app/DMG build changes are needed.

## 2026-10-30

- Corrected subscription pricing to EUR 25/month in the website, checkout button, structured SEO data, crawler summary, documentation and Terms of Service. Stripe configuration is managed separately through the backend STRIPE_PRICE_ID secret.

## 2026-10-28

- Updated subscription pricing to EUR 50/month in the website, checkout button, structured SEO data, crawler summary, documentation and Terms of Service.
- Reviewed the deployed checkout source without changing it: the billed amount is controlled by the backend STRIPE_PRICE_ID. Remote Stripe configuration was not changed; checkout still requires separate backend configuration.
- Checks: parsed structured pricing data; verified displayed prices and Terms, checked local HTML references, and ran git diff --check. No live payment or browser visual test was run.
- Reviewed the native app Scripts/build.py and packaging dependencies; website pricing changes need no app/DMG build updates.
