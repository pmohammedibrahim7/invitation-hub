# Security controls and deployment

Reviewed 22 November 2026. These controls reduce risk; they are not a guarantee that an application is vulnerability-free.

## Current architecture

This is a single-operator Laravel application with a same-origin React admin, session authentication and confirmed two-factor access. Customers do not have accounts. Public invitation links intentionally grant read access to published invitations; they use random 128-bit public IDs. Internal numeric IDs do not grant public access. Admin users with the verified administration permission manage the entire studio, so a creator-ID filter would not represent the current authorization policy.

There are no JWTs, bearer-token storage, third-party webhooks or server-side URL import/proxy endpoints. Do not add JWT secrets, unused webhook endpoints, or browser token storage merely as a security checkbox. The only localStorage entry stores table column visibility. Secrets belong in server environment variables or a deployment secret manager, never VITE-prefixed variables, registry JSON or frontend code.

## Applied and retained protections

- Eloquent/query-builder parameter binding, validated/allowlisted sort fields, strict JSON keys and revision checks. Raw SQL fragments are fixed expressions or use bound values. CSV exports escape formula-like values.
- Laravel request-forgery middleware remains enabled for the web routes, including all API writes. Forms/AJAX use session CSRF tokens. Cross-origin and explicit cross-site writes are additionally rejected. CORS grants no foreign origins. No CSRF exclusions were introduced.
- Confirmed two-factor session plus admin permission on every admin object/API. Authenticated private media delivery; public media must belong to the requested published invitation, slot and feature. Version preview IDs must belong to the requested template. Guest and non-admin role access are tested.
- Passwords use Laravel's hasher and are rehashed after successful authentication if the cost changes. Minimum password length stays 12. Production sessions use Secure, HttpOnly, encrypted, SameSite=Lax cookies; nothing is stored as a JWT in browser storage.
- React text rendering, Blade escaping and textContent for editable content. Prayers, testimonials and event headings are plain text. Static deployment-owned HTML bindings escape inserted values. A per-response nonce CSP disallows inline script handlers, eval, plugins, foreign form targets and foreign framing. Inline styles remain permitted because invitation animation/layout relies on them. Development Vite HMR is exempt only while public/hot exists; never deploy public/hot.
- Uploads are admin-only, throttled and content-sniffed against an explicit image/audio/video MIME allowlist with per-type size limits. SVG/HTML/PHP uploads are rejected. Images are dimension checked before quarantine and decoded/re-encoded before serving; originals remain private and are removed after processing. Audio/video conversion uses explicit formats and file/pipe-only protocols, bounded runtime/duration/dimensions and argument arrays rather than shell strings. Private storage keys have an exact allowlist.
- Showcase/livestream links accept public HTTPS hostnames without credentials, custom ports, IP literals or local/internal host suffixes. Google Maps URLs have a specific allowlist. These links are not fetched by the server. This validation is not a DNS-rebinding-safe fetcher: if URL imports are introduced, implement DNS/IP validation for every connection and redirect, block private/link-local/metadata ranges in IPv4/IPv6, cap response sizes/timeouts and enforce egress restrictions.
- Existing login/2FA/recovery/inquiry/RSVP/write throttles remain; all admin API traffic has an additional ceiling. CSRF endpoint and file uploads are also limited.
- Nonce CSP, nosniff, same-origin framing/resource policy, no-referrer, restricted permissions and production HTTPS HSTS. Invitation/admin/API noindex and private cache policy remain intact.
- Production debug is disabled, sensitive form values are not flashed, logs redact secret fields, bearer tokens, email/token query values and exception details. Rotating logs default to 14 days and private file modes. Existing historical logs were not deleted or rewritten; restrict access and rotate/remove them under your retention policy.
- Source maps are disabled, none ship in public/build, and build verification checks source-map references and recognizable private-key/token formats. This is not a comprehensive secret scanner. Apache rules block metadata, hidden files, directory indexes and source maps; equivalent reverse-proxy rules are required for other web servers.
- Compatible Composer/npm updates were applied and their lockfiles updated. Audit reports are under storage/app/christian-preview/security-*.json. Major upgrades are separate compatibility work; keep recurring dependency audits in CI.

## PostgreSQL row-level security

RLS is **not enabled** in this release. The running local database is SQLite, the supported production schema must remain portable, there are no customer tenants, and the one verified operator intentionally accesses all studio rows. RLS policies added blindly could block public invitations, media workers, migrations or the admin without providing an actual tenant boundary.

For production PostgreSQL use a non-superuser, non-BYPASSRLS application role with only required CRUD privileges; keep the table-owner/migration credentials separate. If customer accounts/tenants are introduced, first add an immutable tenant ownership model and application policies, then transaction-scoped tenant context, FORCE ROW LEVEL SECURITY policies for all tenant tables, explicit public-invitation and worker access paths, and cross-tenant tests using the actual runtime role. Never enable RLS without those tested policies. Database credentials in this workspace were not changed.

## Production checklist

1. Use `.env.production.example` as a reference. Set the real HTTPS APP_URL, unique APP_KEY and database/SMTP/storage credentials on the server. Do not regenerate an existing key without a planned encrypted-data/session migration.
2. Serve **only public/** as the web root. Deny access to dotfiles, source maps, vendor, config, storage, database, resources, node_modules and project manifests. Uploaded files must remain on the private media disk. Do not create a public link to private uploads.
3. Do not deploy storage/app/christian-preview QA databases/scripts/logs, .env files, node_modules, development fixtures, public/hot, .git or debug tooling. Runtime storage remains outside public/.
4. Run `composer install --no-dev --prefer-dist --optimize-autoloader`, `npm ci`, `npm run build`, `npm run security:build`, `php artisan migrate --force` and `php artisan config:cache` in the deployment pipeline. Build checks must finish before manifest-dependent tests/installers run.
5. Terminate HTTPS and configure trusted proxies to the exact load balancer addresses. Do not trust arbitrary forwarded headers. HSTS is emitted on secure production requests; ensure Laravel recognizes HTTPS behind the trusted proxy.
6. Restrict DB/storage/network access. Use maintained PHP, PostgreSQL and ffmpeg/ffprobe packages; Composer/npm audits do not cover OS binaries. Configure and test the encrypted offsite backup workflow in [BACKUPS.md](BACKUPS.md) and apply least privilege to workers and logs.
7. Run `composer audit`, `npm audit`, the regression suite and `node scripts/verify-template-isolation.mjs` for releases. Monitor access failures, rate-limit events and sanitized server errors.
8. If webhooks are later added, verify the provider signature against the **raw body**, enforce timestamp/replay limits, persist idempotency keys and reject unsigned requests before side effects. Only then add the provider-specific CSRF exception. No unsigned webhook route exists today.

## References

- [Laravel request forgery protection](https://laravel.com/framework/docs/13.x/csrf)
- [Laravel hashing](https://laravel.com/framework/docs/hashing)
- [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [OWASP SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)


## Privacy, retention and DPDP readiness (reviewed 22 November 2026)

The public site processes inquiry contact details, invitation content and RSVP responses, so the operator should assess DPDP applicability and its role as Data Fiduciary/processor with its actual business and hosting arrangements. The [DPDP Act](https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf) and [notified 2025 Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) have phased commencement. Rule 1 brings specified core notice/security/rights provisions into force eighteen months after Gazette publication. Do not treat a cookie banner as a compliance certificate.

In particular, Rules 6 and 8 contain retention requirements, including one-year safeguards/log and processing-record provisions. The requested seven-day wedding erasure policy needs a documented legal assessment before those provisions apply. Use per-invitation legal holds for an identified requirement; the global cleanup switch can suspend automated erasure during review. Do not promise that every category of data can legally be erased in seven days.

### Implemented controls

- Public inquiries and live RSVPs require affirmative purpose-specific adult consent; the server records notice version and consent time. Existing records are not retrospectively marked consented. Cookies are separate from inquiry/RSVP consent.
- Optional analytics and external frames are off until selected. The `studio_privacy` receipt is encrypted, HttpOnly, SameSite=Lax, Secure in production, and lasts 180 days. Preferences have append-only versioned evidence without IP or user-agent records. No advertising SDK is present. BroadcastChannel synchronises withdrawals in open tabs.
- Maps/media frames are blocked before assigning network URLs. Legacy HTML uses inactive `data-external-src`; React templates use ExternalFrame. Withdrawal unloads frames, but provider cookies already stored require the browser/provider controls.
- Analytics store coarse public page types and daily HMAC browser identifiers. No IP, fingerprint, referrer, full URL, invitation public ID or RSVP identity is stored in analytics. Admin visits and real invitations are excluded. Counts measure consenting browsers, not all visitors or verified people. Aggregate statistics cannot identify an erased individual.
- Privacy requests are encrypted in the database and visible only through authenticated admin APIs. Verify ownership out of band before disclosure/change. Marking a request resolved does not send email or perform erasure. The operator must action requests and complaints within applicable deadlines and provide nomination/representative handling where required.
- Public business/contact details, privacy additions and terms are editable under Admin → Website. Policy additions are escaped plain text. Relevant setting changes invalidate previous optional-consent notice versions. Complete real business and grievance contacts before launch.

### Scheduler and erasure operations

Run the Laravel scheduler every minute in production (`php artisan schedule:run` through cron/service). For local Laragon testing, keep `php artisan schedule:work` running. Monitor Admin → Website for the last cleanup run; enabling the setting does not install a server scheduler.

`php artisan privacy:purge-weddings --dry-run` reports counts without changing data. The hourly scheduled command without `--dry-run` waits until seven complete days after the final enabled event day ends (also considering the main wedding date), in the invitation's time zone. It rechecks expiry and legal holds inside a database lock, removes RSVP/feature/media links, linked inquiries and the invitation record. Those invitation links then return unavailable. Inquiry-only records with a wedding date use Asia/Kolkata; undated inquiries need manual review. Legal holds on converted invitations protect linked inquiries too, but expired held invitations are disabled publicly.

Unshared attached media is placed in a durable erasure queue and removed through the configured storage abstraction, including generated variants. Storage failures/pending processing are retried; nonzero `media_pending` must be investigated. Media referenced by another invitation or catalog template is preserved. Review customer-media reuse in catalog templates as a separate publication purpose. Storage paths are validated before deletion. The job does not touch template definitions or operator accounts.

The daily `privacy:prune` command removes daily visitor identifiers after 31 days, aggregate counts after 365 days and preference receipts/evidence after 400 days. Withdrawal removes the current browser's retained daily analytics identifiers; historical anonymous totals remain. Neither command erases unrelated undated privacy tickets automatically; review resolved tickets under a documented, justified retention schedule.

### Operator responsibilities outside this code

- Configure HTTPS, trusted proxies, encrypted backups, hosting/access log retention, least privilege, processor agreements, breach response and production monitoring. Configure backups/object-version/CDN expiry consistent with legal holds and approved retention. A restore must reapply expired-record erasure before serving restored data. App deletion cannot erase customer downloads, shared screenshots or messaging caches.
- The product currently accepts adult submissions and household counts. An age checkbox is self-declaration, not verified parental consent. Do not knowingly collect children's personal details/photos; a children's-data workflow requires additional lawful verification and assessment.
- Inventory cloud/email/WhatsApp/map providers, locations and contracts. Review cross-border processing and any notified restrictions. Do not expose private invitation URLs in llms.txt, analytics or sitemaps. noindex and unguessable URLs do not provide access control.
- Add a real privacy/grievance contact and an operational response process. Assess notices in the languages needed by customers. Maintain a breach playbook covering applicable notification duties and evidence preservation. No automated external regulatory notification is sent by this implementation.


## Server-to-server cleanup cron API

This is an alternative when the hosting service can call an HTTPS endpoint instead of running Laravel's scheduler. It runs wedding cleanup and bounded analytics/preference-evidence pruning. Do not run a live purge just to check credentials; start with dry-run mode. No live token is provisioned automatically.

1. On your server, run `php artisan privacy:cron-token`. It prints a random 256-bit bearer token and a `PRIVACY_CRON_TOKEN_HASH=...` line. Store the raw token only in the cron provider's secret/header settings. Put the hash line in the application's private environment and run `php artisan config:cache`. Never commit either value. To rotate, generate a new pair and update both destinations.
2. Call `POST https://YOUR-DOMAIN/api/v1/cron/privacy-cleanup` with headers `Authorization: Bearer YOUR_PRIVATE_TOKEN` and `Content-Type: application/json`. First send `{"dry_run":true}`. Successful responses contain aggregate counts only. Dry runs do not delete wedding/analytics data or update the last-cleanup timestamp.
3. After reviewing the eligible counts, schedule the same POST hourly with `{"dry_run":false}`. GET requests, query-string credentials, extra body controls and omitted dry_run values are rejected. Production requires HTTPS; configure trusted reverse proxies correctly. Admin-session authentication is not accepted as a replacement for the dedicated token.
4. A configured production `CACHE_STORE=database` or shared Redis store must support atomic locks across all application nodes. CLI and HTTP wedding cleanup share a ten-minute lock; parallel requests receive 409 with Retry-After. Keep server/request execution limits below the lock lease. Large installations should use an appropriate CLI/worker execution window rather than raising an HTTP timeout indefinitely.
5. Monitor responses: 200 completed/dry run (check cleanup_enabled); 401 wrong bearer; 403 HTTPS/origin restrictions; 409 another run is active; 415 non-JSON; 422 invalid body; 429 rate limit; 503 unconfigured credentials, unfinished storage deletion or an execution failure. media_pending/retry_required indicates that private storage removal needs retry/attention. Retries are safe after a completed run because expired-record deletion is idempotent. Do not log Authorization headers.

For Linux cron with curl, keep credentials out of the crontab, shell history and process arguments. Create a private curl configuration file such as `/home/ACCOUNT/.config/invitation-cleanup.curl`, readable only by its owner (mode 600), outside the website document root:

```text
url = "https://YOUR-DOMAIN/api/v1/cron/privacy-cleanup"
request = "POST"
header = "Authorization: Bearer YOUR_PRIVATE_TOKEN"
header = "Content-Type: application/json"
data = "{\"dry_run\":false}"
connect-timeout = 10
max-time = 300
silent
show-error
fail
```

Then schedule the executable and configuration path only:

```cron
0 * * * * /usr/bin/curl --config /home/ACCOUNT/.config/invitation-cleanup.curl >> /home/ACCOUNT/logs/invitation-cleanup.log 2>&1
```

Create the logs directory first and apply log rotation. A hosted cron UI can instead store the token as a private Authorization header and the JSON as its POST body. Do not enable both scheduling methods unnecessarily. The HTTP endpoint excludes the web/session/CSRF middleware only for this route; all existing browser form and admin CSRF protections remain in force. Other scheduled application maintenance (for example media:prune) still needs its existing scheduler if you use it.

## Recommended policy defaults

Public privacy and terms pages now include dynamic business contacts, actual data categories/purposes, cookie choices, external providers, adult submissions, rights requests, the final-event retention rule, order confirmation, rupee pricing, revisions, cancellations/refunds, content rights, availability and statutory-remedy safeguards. Admin-entered clauses are escaped additions and are preserved. Fill real business/grievance contacts and agree precise order/pricing/refund terms before accepting payment. The defaults do not invent cancellation fees, delivery promises or a blanket no-refund restriction.

Review the business-specific policy against the [official DPDP Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) and applicable [consumer legislation](https://consumeraffairs.gov.in/pages/consumer-protection-acts) before launch. These are recommended operating terms, not a certification that the business meets every legal obligation.


## Granular admin permissions and configuration

Migration 000015 installs resource/action keys and preserves the protected operator's existing access by attaching the built-in permission catalog. Recommended editable role presets are Analyst, Catalog editor, Invitation editor and Support. The owner role and built-in permission definitions cannot be deleted; custom role grants cannot self-assign the protected owner role through the account endpoint. No customer or staff registration flow has been added.

Every protected admin API and HTML route now runs AdminPermissions after authentication and fresh second-factor verification. New unmapped admin controller actions are denied until a permission decision is supplied. Viewing a module does not grant create/edit/publish/delete/export privileges. Cross-module actions (lead conversion, attaching media, scoped feature changes) require the corresponding permissions from both modules. Permissions are queried from the current database roles, so revoked grants take effect on the next request. The private cron endpoint retains its separate bearer authentication and does not use admin roles.

Access & security contains grouped permission selection, role presets and a paginated activity viewer. Built-in keys are enforced by the server; creating an arbitrary custom key does not automatically secure a new feature. Keep access.manage restricted to trusted administrators because it can delegate permissions. Roles used for normal admin navigation need admin.access and appropriate view permissions; dashboard.view is needed for the default landing page. The current platform remains single-admin; do not treat these permissions as per-customer tenancy or RLS.

Admin write audits store actor ID, the route pattern, HTTP method/status and bounded field names, excluding credentials and field values. They retain no IPs, uploaded content, guest responses or actual invitation URLs. Records are pruned after 400 days. Route-pattern metadata supports accountability without extending the retention of wedding content. Investigate failures to write audit records through protected logs.

Configuration pages are /admin/settings/business, /admin/seo, /admin/settings/privacy and /admin/settings/maintenance. Each has separate view/manage permissions and allowed fields. The legacy /admin/website page remains for the protected full-settings permission. Settings sections cannot be used to write another section's fields. The operator's credentials and cron bearer secret stay outside these settings.

## First-party analytics and SEO configuration

/admin/analytics provides date ranges (up to 366 days), daily page-view charts, coarse page-type totals, aggregate design interest, preview/order/contact actions and consented inquiry-submission events. Daily CSV export has a separate analytics.export permission. Visitor-days sum consenting browsers per day and are not distinct people over a multi-day interval. Daily identifiers have only the existing short retention window, so longer date ranges have partial visitor-day coverage. There is no IP/geolocation tracking, fingerprinting, session replay, search-term capture or private invitation page tracking. The app records no payment transactions, so click counts must not be represented as revenue or completed orders.

Interaction rows store only day, event, public template ID and a total; they are not linked to the daily visitor hashes. Disabled/nonpublic templates are not tracked. Counts are not backfilled when no historical data exists. Existing cookie choices are renewed through the revised privacy notice version before the additional interaction measurements start. Generated preview views, design-detail views and explicit contact/order actions are distinct metrics; repeated user actions can increase totals.

Operational analytics use existing retained records and are filtered by the viewer's module permissions: invitation inventory, inquiries created in the selected period, RSVP response/attendance/party totals, media processing states, managed variant bytes, catalog counts and privacy-operation backlog. Inventory metrics are current snapshots, not historic snapshots. Media bytes are metadata estimates for managed variants and exclude pending originals, backups and provider version history. Wedding erasure naturally reduces retained operational counts. Analytics remain aggregates and never return individual guest messages or inquiry contact details.

SEO configuration supports default title suffix, homepage description, legacy keywords, public share images, locale, Google/Bing verification metadata, public indexing and up to 200 public path overrides. Overrides change metadata and do not create pages. SSR head tags and SPA metadata use the same values. Canonical host URLs stay controlled by APP_URL. Index-disabled pages are omitted from the XML sitemap; personal invitations, demos and admin pages cannot be opted into indexing. Verification fields accept codes only, not scripts. Share images accept public local image/catalog paths or validated public HTTPS URLs; no server-side URL fetching is introduced.

The search-readiness panel checks local configuration only, not live indexing or rankings. Google explicitly [does not use the meta-keywords tag](https://developers.google.com/search/docs/crawling-indexing/special-tags) for indexing/ranking. Use useful content and relevant page titles/descriptions; verify indexing independently in Search Console. noindex and robots directives are not access controls.


## Form validation (admin and public)

Every form uses custom inline validation with `noValidate` / `novalidate`. Required fields use `data-required` rather than the native HTML `required` attribute. The shared implementation is `resources/js/validation/forms.ts` with rules in `rules.ts`; it also covers dynamically added event/section fields, disabled fields, consent, file size/type hints, conditional RSVP guest counts, and password confirmation. Backend 422 errors are exposed by `ApiError.fields` and mapped to uniquely named fields where possible; component summaries remain the fallback.

When adding a form, import the shared validation entry through its page bundle, give controls stable names, set `data-required`, lengths, ranges and optional `data-rule` metadata, and add matching Laravel rules. Client validation is feedback only: requests can bypass JavaScript. Keep authorization, typed/allowlisted server validation, CSRF middleware, rate limits and upload inspection on the backend. Never validate SQL safety by blocking apostrophes or SQL words: use bound query values and allowlisted identifiers/sorts. Render untrusted content as escaped text.

Run `npm run test:forms` for real DOM capture/inline-error checks, boundary validation and a source scan of all forms. Run the PHP suite for server-side CSRF, access, upload, malformed-payload and query-binding regressions. The DOM test dependency is development-only and is not shipped in the application bundle.
