# Animated Wedding Invitation Platform

## Current state

Phase 10 public website is complete and awaiting Phase 11 approval. Read this file before every phase. Update this file after each phase with decisions, structure, completed work, and pending tasks. Provide the phase review and testing checklist, then wait for the explicit instruction `Proceed to Phase X`.

## Architecture decisions

- Laravel modular monolith with Blade server rendering, React for the admin and interactive previews, and Vite for assets.
- PostgreSQL is the launch database. Portable Laravel migrations and application-validated JSON support a staged migration to other relational engines.
- One operator account at launch. Laravel policies and RBAC define access boundaries. Inquiry and RSVP submissions are public and scoped to their respective endpoints.
- Stable random invitation IDs, immutable template releases, and versioned invitation content preserve published links and rendering contracts.
- Global, template, and invitation flags use deny precedence. Media uses storage adapters and stable application URLs.
- Flag definitions start enabled, missing overrides inherit, and broader disables take priority. Guest rendering and RSVP intake share the server policy. Invitation duplicates copy scoped settings.
- Dynamic sections use an ordered JSON list with stable IDs and payload versions. Core edits and section saves share the invitation revision. The guest page applies feature policy before rendering.
- Private media storage uses stable object keys and a Laravel disk selected by environment. Queue workers create optimized variants. Guest URLs authorize against current invitation visibility, attachment scope, and feature policy.
- See [Phase 1 architecture](ARCHITECTURE.md) for the schema, deployment design, and acceptance checklist.
- Laravel Fortify provides same-origin session authentication and TOTP with recovery codes. Administration requires a confirmed factor in the current session and live RBAC permission.
- Admin password recovery uses the Laravel password broker with single-use email links. Password resets preserve MFA enrollment.
- The Composer lockfile resolves for PHP 8.3.16, which is available locally. PHP 8.5 remains the production target.
- Admin uses a Laravel Blade shell and same-origin React/Vite client. Public marketing pages also use Blade, with React loaded on demand for animated template previews. Access writes require recent password confirmation and preserve the required operator role and permission.
- Leads capture inquiries with at least one contact method. Lead revisions guard edits and deletion. Leads can link to a catalog template while retaining submitted template text. Conversion creates an invitation draft and is retry-safe.
- Template slugs are stable. Publication snapshots renderer identity, defaults and schema version. Disabled templates retain their releases and existing lead links. Deployment verifies that all published renderer chunks are present.
- The homepage showcases complete invitation websites through an explicit HTTPS link on enabled templates. Operators choose which examples to list. Guest invitations are never listed automatically.
- The guest invitation page renders semantic Blade HTML and social metadata before loading the pinned React layout. RSVP uses independent per-invitation contact and form options. Invitation HTML and errors carry noindex and private no-store headers.

## Repository structure

- `PROJECT.md` tracks phase status and decisions.
- `ARCHITECTURE.md` contains the Phase 1 design and planned application tree.
- `BACKEND.md` contains Phase 2 setup, API contracts, review and verification checklist.
- `ADMIN.md` contains Phase 3 setup, access controls, review and verification checklist.
- `LEADS.md` contains the inquiry API contract, Phase 4 review and verification checklist.
- `TEMPLATES.md` contains catalog setup, developer release procedure, Phase 5 review and verification checklist.
- `INVITATIONS.md` contains invitation setup, sharing and RSVP behavior, review and verification checklist.
- `FEATURES.md` contains operator instructions, precedence rules, and the Phase 7 verification checklist.
- `SECTIONS.md` contains section authoring instructions, the Phase 8 review, and the verification checklist.
- `MEDIA.md` contains worker setup, storage migration, cleanup, and the Phase 9 verification checklist.
- `WEBSITE.md` contains marketing setup, indexing controls, image provenance, and the Phase 10 verification checklist.
- `resources/views/admin.blade.php` and `resources/js/admin/` contain the admin shell, React screens and styles.
- `bootstrap/`, `config/`, `public/` and `routes/` define the Laravel entry points and framework configuration.
- `app/Modules/Identity/` contains the identity application, infrastructure and HTTP code.
- `app/Modules/Leads/` owns inquiry validation, lead persistence and admin endpoints.
- `app/Modules/Catalog/`, `routes/catalog.php`, and `resources/js/invitations/templates/` contain the catalog module and versioned React renderers.
- `app/Modules/Invitations/`, `routes/invitations.php`, and `resources/views/invitation.blade.php` contain invitation workflows and the guest page.
- `app/Modules/Features/`, `routes/features.php`, and `resources/js/admin/FeatureSettings.tsx` contain feature resolution and management.
- `app/Modules/Invitations/Domain/SectionCatalog.php`, `resources/js/admin/SectionEditor.tsx`, and `resources/views/invitations/section.blade.php` contain section definitions, editing, and guest rendering.
- `app/Modules/Media/`, `routes/media.php`, and the React media library and attachment editor contain management, processing and delivery.
- `app/Modules/Marketing/`, `routes/marketing.php`, `resources/views/marketing/`, and `resources/css/marketing.css` contain public pages and SEO.
- `database/migrations/` and `tests/Feature/` contain the schema and backend integration suite.

## Completed

- Phase 1 system, data, template, invitation, feature flag, security, and deployment designs.
- Phase 1 architecture, scalability, maintainability, performance, and code quality review and implementation acceptance checklist.
- Phase 2 Laravel bootstrap, single-operator provisioning, Fortify authentication and MFA, authorization, RBAC, JSON endpoints and runtime migrations.
- Phase 2 PostgreSQL 18.6 migrations and rollback verified. Three feature tests passed with 35 assertions on PHP 8.3.16.
- Phase 3 responsive admin layout, login and MFA screens, dashboard metric states, single-operator profile and role assignment, and role and permission management.
- Phase 3 production build, PostgreSQL feature suite with 65 assertions, and Edge desktop/mobile workflow verified.
- Phase 4 lead migration, inquiry intake, admin lead management, status filtering, and live Total Leads and New Leads dashboard counts.
- Phase 4 production build, PostgreSQL 18.6 lead migration and rollback, 4 feature tests with 104 assertions, and Edge mobile lead workflow verified.
- Phase 5 category and template management, version publication and previews, lead linking, catalog dashboard count, and build compatibility checks.
- Phase 5 production build, PostgreSQL 18.6 migration and rollback, 4 feature tests with 134 assertions, Edge version previews and lead linking, and the renderer deployment check passed.
- Phase 6 draft creation, lead conversion, version pinning, private preview, sharing, public visibility transitions, RSVP channels and responses, duplication, and live dashboard invitation counts.
- Phase 6 production build, PostgreSQL 18.6 migration and rollback, 4 feature tests with 192 assertions, Edge admin and no-JavaScript guest RSVP workflows, and renderer compatibility passed.
- Phase 7 global, template and invitation overrides, live RSVP, parents and Maps policy, and copied invitation overrides.
- Phase 7 production build, PostgreSQL 18.6 migration and rollback, 4 feature tests with 254 assertions, and Edge verification of all three flag scopes passed.
- Phase 8 ordered dynamic section authoring, validation, flag-aware server rendering, and client countdown enhancement. Reuses the existing invitation JSON schema.
- Phase 8 production build, 4 PostgreSQL 18.6 feature tests with 295 assertions, and Edge authoring, section order, and countdown checks passed.
- Phase 9 media migration, private local and S3-compatible storage adapters, media worker, library and attachment editing, flag-aware guest media, and orphan cleanup.
- Phase 9 production build, PostgreSQL 18.6 migration and rollback, 4 feature tests with 349 assertions, and Edge media worker, attachment, and delivery checks passed on private local storage.
- Phase 10 homepage showcase with direct links to full invitation websites, public catalog and categories, animated template previews, native inquiry form, contact links, about and policy pages, and SEO.
- Phase 10 revised showcase migration and rollback, production build, 5 PostgreSQL 18.6 tests with 400 assertions, and Edge verification of the direct listing link and public site passed.

## Pending

| Phase | Scope |
| --- | --- |
| 11 | Performance optimization |
| 12 | Security hardening |
| 13 | Testing |
| 14 | Deployment |

Modules add their own migrations when implemented. Preserve existing URLs, content contracts, and compatible behavior across all phases.

- 16 November 2026: user-requested homepage redesign within Phase 10; added responsive stationery composition, motion preferences, collection/process/FAQ sections, and database-backed public WhatsApp contact settings under Admin → Website. Existing invitation renderers and URL contracts preserved.

- 18 November 2026: added the user-requested Fouzan Blush & Gold v1 template from the supplied local source, with lazy renderer/CSS/confetti, scoped styles, shared platform data and RSVP, editable section presets, local built-in demos, and an idempotent catalog installation command.

- 18 November 2026: added the requested Engagement Rings v1 and Nikah Storybook v1 replicas, registered independent lazy bundles, local illustrations and fonts, dynamic personal/section data, scoped styles, and admin-compatible catalog installation. Source contact destinations were replaced with platform inquiry/customer RSVP destinations.

- 18 November 2026: added Sujjad Navy & Gold v1, Nabeel Blush Seal v1, and Tashiq Midnight v1 from the three requested public references. Reused the existing Nikah Storybook listing for the repeated first reference. Added the metadata-driven catalog installer, versioned shared rendering module, local artwork/fonts, dynamic customer data and accessible opening/photo interactions.

- 18 November 2026: added requested wedding-fs reference as fs-garden-v1 (Fardeen & Shagufa Floral Glass), with local media/fonts, scoped lazy bundle, dynamic invitation/event details, themed database RSVP, countdown, QR/share and calendar controls; catalog installation and 12 regression tests passed.

- 18 November 2026: added user-approved Fouzan Jasmine & Sage as a separate versioned React template, with ivory/sage/gold palette, original jasmine SVG artwork, 3D envelope and extracted expanding card, reduced-motion/focus handling, dynamic sections and lazy venue iframes. Production build, ten-renderer isolation checks and 12 regression tests (614 assertions) passed.

- 19 November 2026: added Burgundy Velvet, Pearl Garden, Emerald Courtyard and Midnight Moon as independent versioned React entries with distinct 3D envelope mechanisms and original animated SVG themes. Added atomic invitation music selection at creation and a visible music override control in admin. Build, fourteen-renderer isolation checks and 13 regression tests (693 assertions) passed.

- 19 November 2026: fixed Pearl Garden's inset event-card border to follow the arch and centered labels inside it. Fixed Burgundy Velvet's clasp by separating percentage translation from rotation and anchoring its center to the flap-tip height. Production build passed; checked both fixes on desktop and at 390px, including equal seal-top/flap-tip geometry.

- 19 November 2026: retired the active engagement listing; added two Hindu reference designs and two original Tamil variants in dedicated categories. Added retained per-section visibility, editable/hideable event names, six live preview colors with saved invitation choice, and hidden-section media/RSVP enforcement. Build, eighteen-renderer isolation checks and 14 tests (822 assertions) passed.

- 19 November 2026: replaced sample hymn/mantra/prayer content in demos and new invitation presets with a neutral instructional placeholder. Saved invitations and published defaults remain intact. Added Latin/LTR placeholder formatting. Build and 15 tests (841 assertions) passed.

- 19 November 2026: restored original Bismillah and Dua payloads for Muslim wedding samples/new defaults while preserving Hindu/Tamil invocation placeholders and customer-edited prayer text. Targeted regression passed.

- 19 November 2026: added Surya Mahal and Noor Bagh as independent Hindu/Muslim palace templates, with original palace artwork, one-click candle lighting, accessible gold-leaf scratch countdown, live/saved colors and existing admin section/media/RSVP controls. Build, twenty-renderer isolation checks, interaction verification and 15 regression tests (879 assertions) passed.

- 19 November 2026: published palace v2 updates: Noor Bagh envelope/moonlight entry, automatic maps for all event locations in both palace designs, and a visible separate Valima/Walima location. Isolated v2 modules/styles preserve v1 invitations. Build, 22-assertion version-pinning regression and all-renderer/interaction checks passed.

- 19 November 2026: added Christian Weddings with Lily & Vow, Rose Chapel, Emerald Cathedral and Golden Cloister. Four original React compositions/entrances share a frozen lazy engine, six saved/preview colors, existing invitation music/media/RSVP, hideable sections and editable event names. Added optional hymn/Bible verse, HTTPS livestream and independently hideable wedding film with public delivery enforcement. Build, 26-renderer checks and 17 isolated regression tests (1,080 assertions) passed; desktop/390px layouts and category thumbnails verified.

- 20 November 2026: added manual per-template `price_text`, card/detail/demo pricing and WhatsApp ordering using the existing admin website number. Added floating contact to demos/admin invitation previews, including native modal intros. Converted public browsing into a React storefront with server-provided page data, History navigation, SEO HTML fallback, category counts, live template previews and AJAX inquiries. Redesigned the React admin shell, sign-in, dashboard, tables and forms; sidebar navigation now uses History without document reloads. Existing invitation URLs, frozen renderers, authentication/2FA and customer RSVP endpoints remain intact. Full isolated suite: 19 tests, 1,198 assertions; final public transport regression: 46 assertions. Build and 26-renderer isolation/deployment checks passed; desktop/390px public/admin flows and isolated price/inquiry writes verified.

- 20 November 2026: prevented unstyled preview flashes with a critical loading shell, selected-renderer stylesheets emitted in the HTML head, and a React readiness gate that keeps legacy fallback sections hidden until their template mounts. Removed the extra shared-renderer loading hop while retaining lazy template bundles. Added a recoverable loading error state and preserved JavaScript-free fallback content. Build and targeted loading/navigation regressions passed (2 tests, 105 assertions); styled Surya Mahal reload verified in the browser.

- 20 November 2026: removed the duplicate full-width music bar from invitation demos and normal scripted guest pages. Existing themed buttons remain; Royal Gold/original Fouzan gain a compact shared play/pause button. Kept no-JavaScript audio fallback collapsed, retained invitation music enable/disable behavior, and separated music from WhatsApp in previews. Build/lazy isolation passed; browser verified play/pause and zero native audio bars on FS Floral Glass.


### Invitation text blocks and prayer headings — 20 November 2026

Admin → Invitations → Sections supports repeatable Text blocks in every wedding category. Titles are optional; Show title hides the heading while retaining its value, Show this section hides the whole block, and Remove deletes it on save. Blocks can be reordered. Dua 1, Dua 2 and Bismillah now accept optional editable titles alongside existing Arabic and meaning fields. Missing prayer titles retain their historical defaults; explicitly blank titles render no heading. Existing prayers are not rewritten. The JSON sections contract is reused with no database migration. Global/template feature restrictions still apply to prayers and custom_sections. Modern template engines and legacy bindings use shared heading behavior; template code remains separately lazy loaded.


### Public studio design — 20 November 2026

The public React site uses the Love, delivered visual theme: deep botanical ink, coral, pale mint and editorial serif type. The homepage features a code-built floating envelope with a lifting invitation on hover/focus, botanical accents and the existing local wedding photo. Collections use equal-height stationery cards, visible prices, live previews and admin-configured WhatsApp order links. Category, detail, contact and information pages share the theme. Scroll reveals run once per route with IntersectionObserver; reduced-motion preferences disable motion and keep all content readable. History routing, SEO metadata, existing invitation renderers and loading protection remain in place. Build, 22 application tests and all 26 lazy-template isolation checks pass. Desktop and 390px browser checks cover navigation, search, categories and layout overflow.


### Template motion and category ranking — 20 November 2026

Shared invitation motion adds once-per-visit fades, short upward slides and staggered event cards, while preserving legacy/envelope animation controllers. Palace heroes use viewport-fixed backgrounds; cropped gallery/story photos get subtle depth. Reduced-motion visitors see static readable content. Public religion cards and filter tabs are ordered by available template count descending, then category name/id for ties; unpublished/inactive templates do not contribute. The order is supplied by the shared marketing query to React and Blade pages.


### Five new wedding designs — 20 November 2026

Added Gilded Heirloom and Swan & Silk to Christian Weddings, plus Pearl of the Crescent, Layali Andalus and Qamar & Copper to Muslim Wedding. Original SVG art uses faceless couples and contains no third-party watermark/branding. All use existing invitation-level content, sections, features, maps, RSVP, music, colors and pricing. The shared storybook engine and each versioned wrapper stay lazy. Full regression suite: 24 tests, 1,508 assertions.


### Storybook visual correction — 21 November 2026

Replaced the repeated arched card presentation in the five new storybook invitations with five different event layouts. Reworked Swan art/composition and the Arabic palettes/artwork; maintained the existing dynamic event/section data and invitation-level controls. New original swan illustration is optimized WebP and only loads in Swan. Existing templates outside this collection are unchanged.


### Sculptural editions — 22 November 2026

The five collection entries now publish V2 renderers: christian-heirloom-v2, christian-swan-v2, muslim-pearl-v2, arabic-andalus-v2 and arabic-qamar-v2. They use the separate edition-shared-v1 engine. Existing invitations remain pinned to their original renderer/version, content and public URL; publishing these new catalog versions does not migrate saved invitations. Prices and catalog identities are retained.

New original 3D-rendered WebP scenes use antique gold and silk, mother-of-pearl, carved walnut/teal and copper celestial sculpture. Swan retains its original lake watercolor. New Muslim and Christian couple renders have completely blank faces, without eyes, nose or mouth. These are lightweight rendered images with subtle CSS motion, not WebGL models. The six new shared assets total about 1.06 MB; only the selected scene and lazy couple artwork load. Exact prompts and asset provenance are in public/images/templates/edition-shared-v1/ARTWORK.md.

Each design has a distinct event composition: a gilt open folio, pearl invitation leaves, terracotta tabs on teal programme sheets, copper observatory posters, and a lake-inspired timeline. Default section ordering differs by design and remains editable for each invitation. Existing editable event names, optional headings, custom blocks, visibility, maps, RSVP, music and color controls are retained. Reduced-motion preferences are respected. No database migration or new runtime dependency is required.

Validation: production build and all 36 lazy-renderer isolation checks passed. Full regression suite passed with 25 tests and 1,634 assertions, including version pinning, preserved prices, idempotent installation, new default ordering and noindex previews. Desktop/mobile browser review covered the new artwork, blank-face couple portraits, event layouts and navigation.


### Garden, Romance and Regency collections — 22 November 2026

Added nine independent V1 catalog entries: garden-muslim/christian/hindu, romantic-muslim/christian/hindu, and regency-muslim/christian/hindu. Their display names are Embroidered Garden, Ivory Romance and Regency Reverie with faith suffixes. Each belongs to the existing corresponding wedding category. The visual references are the invitations within the phone demos at thedigitalyes.com/demo/embroidered-garden, /romantic and /bridgerton. Artwork is newly generated original imagery, not downloaded reference assets; these are close visual adaptations rather than pixel-identical copies.

The collection uses couture-shared-v1 with scoped couture-v1 CSS. It has an embroidered linen garden, ivory embossed floral doors with a music-box-inspired couple stage, and a powder-blue lace envelope with a Regency salon interior. Original artwork and exact built-in generation prompts are in public/images/templates/atelier-shared-v1/ARTWORK.md. Blank-face 3D Muslim/Christian portraits reuse our original edition-shared-v1 assets; a new blank-face Hindu portrait has no eyes, nose or mouth. WebP artwork is loaded per selected design and couple images are lazy. No new runtime library is installed.

Demo and starter events are copied from existing faith-specific templates: Nikah/Valima; Holy Matrimony/Wedding Reception; Haldi Ceremony, Mehndi & Sangeet, The Wedding and Reception. No reference-site dress code, travel, gifts or recovery-day sections are introduced. Editable titles, optional headings, custom blocks, individual section visibility/order, maps, countdown, gallery, film, livestream, RSVP and music retain the existing data/feature contracts. Six existing invitation colors are available in preview and the admin invitation settings. New schema columns are unnecessary.

Install using php artisan catalog:install-templates followed by the nine versioned keys. The installer is idempotent. Existing invitations and catalog versions are retained. During implementation an internal folder-name collision was corrected: the new engine moved into couture-shared-v1 and the existing Atelier engine was recovered from its last verified production module with original behavior and base/envelope styles retained.

Validation: full regression suite passed with 26 tests and 1,908 assertions, including a nine-template integration test with 274 assertions. All 45 lazy-renderer checks passed. Production build passed; browser checks covered phone/desktop composition, opening animation, existing faith-specific event sets, maps and no horizontal overflow.


### Admin catalog, testimonials and public SEO — 22 November 2026

Templates now have separate SPA list, View and Edit routes, including direct navigation and browser Back. The View page embeds an authenticated, noindex template preview (including disabled templates and older versions) in an iframe inside the studio, with phone/desktop preview sizes. It does not replace the admin shell or show editing forms below the list. Editing retains category, price, visibility, version publishing, feature overrides and thumbnail/preview media attachment controls.

The template grid uses @tanstack/react-table v8. It has server-side search across the whole catalog, category/status filters, sorting, page size and first/last/next/previous pagination, total/result counts, column visibility, current-page row selection, filtered-all-results and selected CSV exports, refresh/reset and thumbnail previews. Action links remain pinned at the right edge. Filter/sort/page state is stored in the list URL and column visibility in local storage. CSV values that might be interpreted as spreadsheet formulas are escaped. Two original typography-only Royal Gold layouts now also have faithful code-authored SVG covers. Custom template thumbnails use authenticated media delivery in admin.

A portable testimonials table stores real customer names, optional subtitles, text, integer 1–5 stars, publication status and display order. Admin has add/edit forms with live star/card preview, draft/published filters, search, pagination and reversible archive/restore. Only published, non-archived testimonials appear on the homepage in both server-rendered HTML and SPA data. Nothing is seeded into the actual customer database. QA samples and the dummy operator are confined to storage/app/christian-preview/admin-catalog-qa.sqlite on a separate localhost-only temporary server.

Public /sitemap is linked in the footer and lists only public pages, available categories and enabled published designs. Existing /sitemap.xml now includes actual template modification dates; /robots.txt advertises it. Invitation URLs, demos, admin pages and API endpoints are excluded. Private pages/APIs have consistent noindex and private/no-store headers; invitations retain existing noindex behavior. Public canonical URLs and social metadata remain in server HTML and update during SPA navigation. Built-in raster covers are now available for social previews with a studio image fallback. Collection ItemList, template CreativeWork, publisher and breadcrumb structured data describe visible public content. Company testimonials deliberately do not add self-serving AggregateRating markup.

Validation: production build passed; full regression suite passed with 29 tests and 2,000 assertions. New integration coverage checks filtering beyond one page, CSV formula safety, disabled-template admin preview/authorization, testimonial star validation/publication/escaping/archive and sitemap privacy. The local database migration was applied.

Production SEO follow-up: set APP_URL to the final HTTPS domain, then run php artisan config:clear. Verify that the canonical URLs, robots.txt and sitemap.xml use that domain. Submit /sitemap.xml through the domain's Google Search Console property and use URL Inspection and Rich Results Test after deployment. These steps require the site's domain/Search Console ownership and are not completed by local development. Keep genuine useful public template descriptions and approved customer testimonials current. Search rankings or review stars in results are not guaranteed.

References: [TanStack v8 manual pagination](https://tanstack.com/table/v8/docs/guide/pagination), [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Google review snippet policy](https://developers.google.com/search/docs/appearance/structured-data/review-snippet).


### Prayer headings and security review — 22 November 2026

Invitation details now include a direct Prayer headings editor for Bismillah, the first Dua and the second Dua. Each heading can be renamed, blanked or independently hidden while preserving the prayer. Saving uses the existing revision-protected section endpoint; no schema or content migration is needed. Whole-section visibility and prayer/body editing remain in Edit sections. Section forms now clearly label the guest-facing heading.

Security review retained bound SQL queries, validated field allowlists, CSRF-protected session requests, confirmed 2FA/admin authorization, random invitation IDs, scoped public-media access, hashed passwords and existing rate limits. Added nonce CSP and browser security headers, enforced secure encrypted production session cookies/debug-off, same-origin write enforcement and closed CORS, public HTTPS URL constraints, pre-quarantine image dimension checks, exact private storage key validation, section/list size caps, an admin API rate ceiling, login rehashing, redacted rotating logs, sensitive flash exclusions, source-map/deployment metadata protection and a production configuration reference. Compatible dependency updates were applied (14 Composer packages and 41 npm package updates); both audits report zero known advisories after updating.

SECURITY.md records the applicable protections and deployment work. JWTs and webhooks are absent. PostgreSQL RLS was not blindly enabled: local execution uses SQLite and the single-admin model has no tenant boundary. The documented PostgreSQL production setup uses a least-privilege runtime role and separate migration role; future tenant accounts require a tested RLS policy design before enabling it. Existing keys/passwords/database permissions and historical logs were not changed or deleted.

Validation: production build, security asset scan, all 45 lazy-renderer isolation checks, and the actual prayer-heading React component render checks passed. The full isolated SQLite suite passed with 36 tests and 2,075 assertions, including real CSRF rejection/acceptance, cross-origin denial, unauthorized object access, public URL restrictions, upload MIME/dimensions, security headers/nonces, log redaction and title visibility/escaping. A final browser visual pass could not run because browser access became unavailable; this limitation does not affect the completed automated checks. Deployment/server/OS controls still need the documented production verification.


### Category management visibility — 22 November 2026

Moved category management out of the collapsed area below the template table into a visible Categories sidebar page at /admin/categories. Templates also has a Manage categories link beside Add template. Categories support search, status filtering, template counts, add, rename and immediate reversible Enable/Disable controls. The editor keeps existing slugs stable when renaming.

A portable boolean categories.active flag defaults to true, preserving current category visibility after migration. A disabled category and its designs are excluded from public collection/category/detail/demo pages, HTML/XML sitemaps, public template media and new public template-specific inquiries. The category and its templates remain manageable in admin, template-level active flags are retained, and already generated invitation URLs/content/media access remain independent. Re-enabling restores available designs; reinstalling a registered template does not reset category visibility. Existing customer data is not migrated or removed.

Validation: production build, security asset check and all 45 template isolation checks passed. Full regression suite passed with 37 tests and 2,103 assertions, including rename, disable/re-enable, stable slugs, catalog/sitemap visibility, rejected inquiries for hidden designs and unchanged existing invitations.
