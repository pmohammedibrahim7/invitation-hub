# Phase 1 architecture

## System and technology

Use a single Laravel 13 application on PHP 8.5 in production with React 19.3, TypeScript, and Vite. Lock Composer dependencies in Phase 2 and frontend dependencies when React is introduced in Phase 3. The Phase 2 lock resolves for PHP 8.3.16 to support the local development environment. Blade emits initial public and guest HTML, metadata, and HTTP policy. React powers the admin client, progressively enhances invitations, and loads public template previews on request. [Laravel release notes](https://laravel.com/framework/docs/13.x/releases) · [React versions](https://react.dev/versions)

Use a modular monolith with HTTP controllers and Form Requests at the boundary, typed application commands and DTOs for workflows, Laravel policies for authorization, and Eloquent behind module-specific persistence interfaces where substitution or query isolation is needed. Keep writes transactional within PostgreSQL. Use a post-commit queue for media work, Laravel filesystem adapters for storage, and environment-selected cache, session, queue, and mail drivers. Start with shared database-backed drivers for modest traffic. Scale those workloads independently with a compatible shared service as load warrants.

```text
app/Modules/
  Identity/  Leads/  Catalog/  Invitations/  Features/  Media/  Settings/  Audit/
  <module>/Application/  Domain/  Infrastructure/  Http/
resources/js/
  admin/  public/  invitations/sections/  invitations/templates/  shared/
routes/
  web.php  admin.php  api.php
database/
  migrations/  factories/  seeders/
tests/
  Unit/  Feature/  Browser/
```

Introduce module folders as needed. Keep routes and policies near the module boundary. Define named routes, stable input and output DTOs, and server-side field allowlists. Reserve `/api/v1` for explicit API consumers. Use PHPUnit with real PostgreSQL for persistence and HTTP tests, TypeScript checks and component tests for renderers, and Playwright for guest and admin flows.

## Relational model

Use integer internal keys, explicit foreign keys, and plain constrained status values. Store timestamps in UTC and each event's IANA time zone with its local schedule. Apply destructive cascades only to dependent records with no independent retention obligations. Archive catalog entries and invitations when published history depends on them.

| Tables | Fields and constraints |
| --- | --- |
| users, roles, permissions | Unique normalized email and stable role and permission keys. Account status, password hash, MFA and recovery state. |
| user_roles, role_permissions | Composite unique foreign keys per assignment. One active operator provisioned at launch. |
| leads | Name, mobile, WhatsApp, email, wedding date, message, optional interested template, status, revision, and optional converted invitation. Phase 4 stores the submitted template name. Phase 5 introduces catalog linking. Phase 6 adds the invitation relation and conversion transaction. Lock the lead during conversion and reuse its existing conversion on retry. |
| categories, templates | Unique stable slugs, category relation, display name, active state, featured ordering, thumbnail and preview references. Index category, visibility, and display order for catalog queries. |
| template_versions | Template FK, unique version per template, globally unique renderer key, schema contract, immutable defaults and release reference, state and publication time. Discoverability and availability for new invitations are separate from rendering eligibility for existing ones. |
| invitations | Unique immutable public ID, pinned template version FK, creator FK, draft/published/disabled state, write revision, publish time, versioned content JSON. Index status and publish time. Write against the expected revision to prevent lost edits. |
| rsvp_responses | Invitation FK, unique invitation-scoped submission token, guest name, attendance status, guest count, optional message and submission time. Index invitation and submission time for paginated admin views. |
| features, template_features, invitation_features | Unique feature key and global state, with unique scope-plus-feature pairs for template and invitation overrides. Missing scoped row inherits. |
| media, invitation_media, template_version_media | Media holds logical disk, unique disk-plus-object key, checksum, MIME, length, lifecycle state and rendition metadata. Join tables track references including stable section item IDs. Template catalog asset FKs track thumbnail and preview references. |
| settings, activity_logs | Unique setting key and typed JSON value. Audit records include actor, event, subject type and ID, time, and redacted metadata. Index subject and time. |

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : grants
    ROLES ||--o{ ROLE_PERMISSIONS : includes
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : maps
    USERS ||--o{ INVITATIONS : creates
    USERS o|--o{ ACTIVITY_LOGS : acts
    CATEGORIES ||--o{ TEMPLATES : groups
    TEMPLATES o|--o{ LEADS : interests
    INVITATIONS o|--o| LEADS : converts
    TEMPLATES ||--o{ TEMPLATE_VERSIONS : releases
    TEMPLATE_VERSIONS ||--o{ INVITATIONS : renders
    INVITATIONS ||--o{ RSVP_RESPONSES : receives
    FEATURES ||--o{ TEMPLATE_FEATURES : scopes
    FEATURES ||--o{ INVITATION_FEATURES : scopes
    TEMPLATES ||--o{ TEMPLATE_FEATURES : configures
    INVITATIONS ||--o{ INVITATION_FEATURES : configures
    MEDIA ||--o{ INVITATION_MEDIA : references
    INVITATIONS ||--o{ INVITATION_MEDIA : uses
    MEDIA ||--o{ TEMPLATE_VERSION_MEDIA : references
    TEMPLATE_VERSIONS ||--o{ TEMPLATE_VERSION_MEDIA : uses
```

Persist content as application-validated JSON through Eloquent casts and portable Laravel column definitions. Keep searchable fields, relationships, submission records, and flag precedence in relational storage. Avoid JSON-path queries, native enums, vendor search operators, triggers, and engine-specific indexes. Validate canonical identifiers and normalized uniqueness consistently across collations.

For a future database move, create the destination with the same Laravel migrations, verify its PDO driver and SQL behavior, then rehearse a dependency-ordered logical export/import that preserves keys, UTF-8, timestamps, nullable values, JSON and ID sequences. Compare row counts and canonical checksums, verify foreign keys and published routes, and run the full suite on the destination. Schedule a write freeze, repeat the verified transfer, retain the source as a rollback snapshot, and switch configuration only after reconciliation. Coordinate rollback with any writes accepted after cutover.

## Invitation content and template releases

Store a schema version and ordered sections in the invitation document. Each section has an immutable item ID, type, payload version, and validated payload. The section registry maps each type and version to its validator, editor, visibility rules and renderer. Support Bismillah and its meaning, invitation message, bride and groom, parents, Nikah, Walima and reception, duas and meanings, gallery, video, music, RSVP, countdown, best compliments, family members, Google Maps and titled custom content. Use arrays of identified items for repeatable sections and media. Store feature options and RSVP configuration as structured JSON. Empty sections disappear using type-specific checks that preserve meaningful false and zero values. Apply request and byte limits for reliability without a fixed number of sections or database columns per type.

Developer-shipped layouts use an explicit build-time registry and version-specific dynamic imports. A release freezes its renderer identity, schema contract, defaults and intentionally referenced assets. Publishing a release requires the deployed server and client registries to resolve its key. Publishing an invitation pins one release and validates its content and media in a transaction. Existing invitations retain their renderer and compatible assets through deployment and rollback. Maintain fixtures for published renderer versions and fail CI when a referenced key or its assets would disappear. Use additive schema readers or explicit version adapters. A future declarative layout renderer can implement the same registry contract with versioned structured layout definitions.

Issue a 128-bit cryptographically random public ID encoded as 32 lowercase hexadecimal characters. Enforce uniqueness in the database and retry collisions. Keep the route `/invite/{publicId}` stable across edits and releases. Duplicate creates a new draft and public ID, copies the content and template pin, and links existing media without copying RSVPs. Disabled and draft invitations return a generic 404 publicly. Re-enabling restores the same URL. Admin preview requires an authenticated session. Keep the original domain or a permanent forwarding domain for old links after a host migration.

Every invitation response, including errors, carries `X-Robots-Tag: noindex`. Successful invitation HTML contains a matching robots meta tag. Exclude invitations from sitemaps and allow crawlers to fetch the noindex directive. Social metadata is rendered on the server and defaults to groom name, bride name, and wedding date. Per-invitation modes are default, generic preview, or custom approved text and image. Robots directives are indexing controls. Anyone holding a published link can read the content, and third-party services may retain shared previews. The marketing catalog uses canonical URLs, dynamic meta tags, Open Graph and Twitter cards, structured data, a sitemap, and robots.txt.

## Flags and RSVP

Resolve flags on the server. A global off denies every scope. A template off denies all invitations pinned to any release of that template. An invitation off denies that invitation. When no level denies the feature, it is available. Missing scoped rows inherit and unknown keys fail closed. Apply this policy to rendering, configuration, and guest writes. Live template flags deliberately apply across releases. A release update changes the renderer available for new invitations. Explicit flag administration can change section visibility for existing invitations. Keep saved section data when hidden.

The invitation RSVP document controls call, WhatsApp, and stored form independently. The RSVP feature gate wraps all modes, and missing required contact data hides affected contact actions. Generate `tel:` and WhatsApp links from normalized phone numbers. The form endpoint resolves a currently published invitation and rechecks effective flags and form configuration inside the write transaction. Validate attendance and party size, throttle by invitation and client, use an idempotency token to deduplicate retries, and display submissions only in authorized admin views. Exclude response data from public payloads, URLs and routine logs.

## Media, deployment, and operations

Store object keys and logical disk names behind Laravel's filesystem abstraction. Use local or mounted storage on one server and shared storage or an object adapter across replicas. Use stable application media URLs, enforce live invitation visibility for guest media, and serve marketing assets separately. Quarantine uploads, verify decoded file type and resource limits, process variants asynchronously with isolated workers, and activate assets only after processing succeeds. Strip image metadata, generate responsive renditions and video posters, and use credential-free public links for approved external contact pages. Protect referenced assets from cleanup using the relational references and a delayed, idempotent deletion workflow.

```text
HTTPS reverse proxy
  -> Laravel/PHP-FPM replicas -> PostgreSQL
         -> shared session/cache/queue
         -> filesystem or object storage
  -> fingerprinted frontend assets
Queue workers and scheduler -> PostgreSQL and media storage
```

Deploy on self-hosted Linux, a VPS, dedicated hardware, a cloud VM or Docker using equivalent processes. Run one scheduler leader, health-check all services, keep storage on private network paths, and deploy matching PHP and browser artifacts from one release. Use expand-and-contract migrations and keep compatible assets during rolling deploys. Configure origins, proxy trust, TLS, mail, cache, queue, database and disks via environment variables. Keep encryption keys and credentials in secret management. A complete provider move requires source or release artifacts, database backup, environment configuration and secrets, and the media objects or continued access to their storage. For media cutover, copy keys, verify checksums, freeze or mirror writes during final sync, switch the disk configuration, and retain the original objects through rollback validation.

## Design review

| Area | Review and acceptance concern |
| --- | --- |
| Architecture | Keep modules in one deployment with explicit transaction ownership. Future customer accounts, tenancy, AI, billing and integrations can extend application commands and policies as requirements mature. |
| Security | Provision the single admin through an operator command, enforce MFA and secure session rotation, disable public registration, require per-action authorization and CSRF protection, and rate-limit login, inquiry and RSVP. Escape user content, allowlist URL schemes and embed sources, use parameterized queries, enforce CSP and HTTPS headers, and redact public IDs and sensitive content from access and audit logs where possible. Define retention and restore procedures for PII, audit records and media. |
| Scalability | Paginate catalog, leads, invitations and RSVP results. Use indexed status and foreign-key lookups, batch related records, process media out of band, and keep web instances stateless. Capacity is bounded by provisioned resources. The schema has no invitation-count quota. |
| Maintainability and code quality | Separate renderer contracts, public projections and admin DTOs. Use immutable releases, compatibility fixtures, lockfiles, lint and static analysis in CI, and shared validation between all server write paths. |
| Performance | Load only the selected template module and its dependencies. Optimize fonts, animate with reduced-motion support, defer offscreen galleries and video, and make music opt-in. Start with private no-store invitation HTML and live visibility checks. Cache public catalog responses and immutable assets. Measure Lighthouse 95+ under a documented mobile profile on marketing pages and representative invitations. |
| Operational risk | Release retention increases storage and QA cost. Retain prior renderer assets and fixtures. A storage or domain move can break published invitations if objects or forwarding are omitted. Verify old links and assets before retiring infrastructure. |

## Testing checklist for implementation

- [ ] Provision exactly one operator and check MFA, RBAC, CSRF, authorization on every write, and session recovery.
- [ ] Exercise inquiry validation, throttling, concurrent lead conversion and retry behavior on PostgreSQL.
- [ ] Publish two releases of a template and verify old invitations, URLs and assets render across a deployment and rollback.
- [ ] Check draft, preview, duplicate, disable, re-enable and concurrent edit behavior.
- [ ] Verify secure ID format, sitemap exclusion, robots directives, and each social-preview mode in initial HTML.
- [ ] Exercise every flag combination, inheritance, default handling and empty-section filtering in both SSR and guest actions.
- [ ] Test call, WhatsApp, form, combined and disabled RSVP modes, repeated submission tokens, admin access and persistence.
- [ ] Test Arabic and Unicode round trips, historic JSON fixtures, repeatable content, unsupported schemas and unsafe URLs.
- [ ] Test upload spoofing, oversized inputs, processing retries, referenced media cleanup, disk migrations and backup restoration.
- [ ] Verify the selected template bundle, mobile Lighthouse scores, keyboard and reduced-motion behavior, and representative load.

Phase 1 delivers this design and the project ledger. Schema migrations, Laravel and React implementation, deployment, and runtime verification begin in their designated phases.
