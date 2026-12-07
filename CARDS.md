# Invitation cards

Product formats and religious collections are independent. Existing website templates, categories and URLs stay in their existing catalog. Card templates use the same category IDs but a separate catalog and private customer documents; a printable card is not a published invitation website.

## Workflow

- Public samples: `/cards`, `/cards/{slug}`. Twenty-one dummy designs across Muslim, Christian and Hindu collections. Customers request cards through WhatsApp or the inquiry form. Card requests are stored in Leads with `card_design_id`; customer editing and public downloads are not provided.
- Admin: `/admin/cards`. Create a card, edit text blocks and two-column events, choose fonts/colour/direction, optionally reference a ready uploaded image, set page dimensions, four margins, border and decorative settings. Select ready images from the Media library picker; upload/refresh/load-more controls are provided, and media permissions are required. Font families are self-hosted; Tamil and Arabic are loaded using representative text before painting. Wording is manual, not automatically translated.
- Set the actual final event date and IANA timezone for each customer card. Save privately, then export PNG, JPG, PDF or GIF. Save/revision checks prevent exporting stale content. Local downloaded files and delivered customer copies cannot be erased by the server.
- Product formats can be added/renamed/disabled under Product formats. Additional card-based formats reuse the card renderer; assign designs to them in Card designs & prices. New rendering technologies/layout engines remain developer-owned. The existing website format cannot be disabled through this new UI.

## Rendering and limits

The editor is structured blocks, not a free-position canvas. Content is a validated JSON snapshot (up to 80 blocks, 150 KB); no new columns are needed for additional wording/blocks. Size limits are 90–300 mm wide, 90–420 mm tall. Margins are 8–45 mm with at least 50 mm usable width/height. PNG/JPG/PDF use up to 300 DPI capped at 12 megapixels per page, with a 60-megapixel document budget. PDF uses the selected physical dimensions and embeds a high-resolution raster image, preserving glyph appearance. It is not a CMYK/separated or text-editable commercial-prepress PDF, and no bleed/crop marks are claimed. All formats use the same paginated layout and drawing functions as preview. PDF contains every page; multiple PNG/JPG/GIF pages download as numbered files in one ZIP. A single image page remains a normal image download. Content paginates automatically, up to 30 pages. Missing media or invalid layout settings block export. Ordinary blocks stay together when possible; long text and both event columns continue without loss. Explicit page breaks and keep-together controls are available. Images scale down to fit a page. GIF has 24 frames, a three-second loop, and a maximum long edge of 720 px, using a self-hosted worker. Text stays stationary while decoration animates. Preview motion respects reduced-motion settings and pauses when hidden.

The initial engine and versioned design keys are v1. Keep this renderer available for saved documents; future layout algorithms require a new renderer version and explicit dispatch, never an in-place change. Documents pin their original key and snapshot, so changing template name, price, sample colours or availability does not change saved cards. The installer preserves existing settings. Design names/prices and category/format assignments are admin-controlled; layout registration remains deployed code in `resources/js/cards/designs.json`.

## Security and retention

All customer APIs require session auth, MFA, CSRF, rate limits and explicit `cards.view/create/update/export/manage` permissions. No public customer-document route exists. SVG/HTML/user URLs are not used for card rendering: text is drawn as text; image references are opaque IDs from inspected private media. Export encoders are lazy-loaded, client-side and do not transmit content to external services. Server validation allowlists every setting and nested block key. Atomic revision checks prevent lost edits; media references are kept in `card_media` and protected from deletion while attached. Format/category disablement hides public samples and prevents new orders; old private documents remain manageable.

The existing authorised cleanup cycle includes expired card documents and attached unshared media, seven days after the specified final event day ends. Legal holds and the global cleanup enable switch are respected. No live purge was run during development. Backups/downloads need separate retention handling.

## Validation

`npm run test:cards` exercises the actual renderer, PNG/JPG/PDF exporter and GIF worker using a native canvas test runtime, checks physical PDF dimensions, sample fit, Tamil/Arabic output, animation, and overflow rejection. `CardsTest` covers public samples/filters, Leads, auth/permissions/CSRF, settings, revisions, pinning and isolated cleanup. The canvas test dependency is development-only. Production export libraries load only on an export request; existing website renderer isolation checks remain applicable.


## Photo cards and pagination update

Twelve new Christian/Hindu photo designs add editorial covers, glasshouse portrait pairs, polaroid letters, champagne ovals, satin albums, storybook keepsakes, haldi portraits, haveli arches, jade/Patola frames, Rani Rose chronicles, indigo journals and saffron booklets. Samples use clearly labelled placeholders, never customer photos. All page compositions, colours, fonts, margins, borders, wording and photo blocks remain editable; old saved cards are not replaced with new samples.

Use **Add bride & groom photos** or change a block to one photo/two photos. Upload JPG/PNG/WebP directly from that block (8 MiB cap) or select a ready Media image. The existing media validator inspects file contents and dimensions. A media queue worker is required: `php artisan queue:work --queue=media --sleep=1 --tries=3 --timeout=300`. The editor shows processing status and attaches only ready assets. Photos stay in private storage with access checks; both sides of a portrait pair participate in attachment protection and wedding retention. Stop-waiting cancels attachment polling, not an already received upload; that asset remains in Media.

Photo controls include rectangle, rounded, circle, oval, arch and polaroid frames; contain/cover fit; horizontal/vertical crop position; and height. Bride/couple and groom crop positions can be adjusted independently in portrait pairs. The full preview shows numbered pages. Use Start on new page to separate a cover or event insert. Use Keep together for whole blocks that fit a page. Text larger than a page is split at line boundaries, retaining both columns. Existing one-page cards remain one page when their content fits.

New designs install with `php artisan cards:install-designs`; repeat calls preserve existing prices, names and disabled states. Static image ZIPs contain every numbered image. Multi-page GIF exports contain one complete decorative loop per page in the ZIP. Browser exports process pages sequentially and lazy-load ZIP/PDF encoders. Preview caches decoded private images and animates visible pages only.


## Physical stationery catalog and availability (23 November 2026)

All 21 catalog samples now use 5 × 7 inch (127 × 177.8 mm) physical stationery proportions: original fine botanical, olive, lotus, ribbon and heritage engraving, print-style typography, inset rules and generous margins. Photo samples use small, clearly marked frames instead of human silhouettes. Two booklet designs retain an intentional cover/insert; other sample cards fit a single page. Customer documents retain their saved content, page size and layout.

**Admin → Features → Cards on the public site** controls public card listings and inquiries. When off, the public navigation hides Cards and card links redirect to Websites. Authorized staff can still manage and export cards in Card Studio.

The admin sidebar groups **Website templates** and **Cards** inside **Templates**. Migration `2026_11_23_000017` sets standard card prices to ₹50 and photo card prices to ₹69. Website template prices are untouched. Prices remain editable for each card design, and repeat `cards:install-designs` calls preserve manual changes. Future card installs use the same ₹50/₹69 defaults.


## Reference artwork cards and lifecycle (23 November 2026)

Ten additional reference-inspired physical card designs bring the catalog to 31: Eucalyptus Wedding Letter, Thendral Banana & Brass, Burgundy Rose Wedding Suite (wedding/reception pages), Ruby Lantern Nikah, Blush Peony Promise, Kalyana Jasmine & Gold, Silver Blue Wedding Vows, Peony Hands Wedding Card, Emerald Gilt Nikah and Blue Porcelain Family Letter. They use the existing Muslim, Christian and Hindu categories. Names and venues are examples; Arabic, English and other wording remains editable. People in decorative artwork have featureless faces. The hands photograph contains no faces. New standard designs are ₹50 and Peony Hands is ₹69.

New artwork is saved under `public/images/cards/` and allowlisted by `resources/js/cards/artwork.json`; source PNGs are retained in `storage/app/card-artwork-sources/`. Background selection, visibility (None), opacity, typography, colours, margins and content blocks can be changed in the private editor. Artwork is a decorative bitmap: individual painted flowers or clothes are not editable text or vector objects. Uploaded customer photos remain separate private media. Previews defer image loading until within 400px of the viewport; exports always load the required artwork before encoding. See `CARD-ARTWORK.md` for the generation prompt set and asset inventory.

Both website templates and card designs now have enable/disable actions and Delete. Deletion is a retained tombstone (`deleted_at`), not a physical row or file purge. It removes the template from collections, selection lists, catalog counts and public previews, blocks re-enabling through normal edit/status endpoints and keeps existing invitation URLs, versions, saved card revisions and exports usable. Re-running installers does not restore deleted catalog entries. Existing website invitation duplication from a deleted template is blocked; already-created invitations can still be managed.

Delete requires the separate `templates.delete` or `cards.delete` permission. The owner receives them through migration `000018`; existing staff roles are not silently granted deletion. Status changes use `templates.update` or `cards.manage`. Routes retain authentication, CSRF, permission, global card feature flag and write-rate-limit protections. No live customer templates were deleted as part of this update.


### Sample portraits in empty frames

Public card previews, the admin design list and the live editor preview populate empty photo frames with fictional cultural sample portraits. Individual bride/groom frames crop the appropriate half; couple frames show both people. Supplied customer image IDs always take precedence, and failed private image loads are not masked by a sample. Samples are opt-in `CardCanvas` rendering context, not saved document content. Customer PNG/JPG/PDF/GIF exports do not request sample assets. Website demo-only couple/gallery gaps also receive sample portraits; configured demo images and real invitation media stay unchanged. See `CARD-ARTWORK.md` for asset paths and prompt notes.
