# Phase 10 public website

Run `php artisan migrate`, `npm ci`, `npm run build`, and `php artisan serve` after completing the [backend setup](BACKEND.md). Open the displayed origin. In `/admin/templates`, publish and enable a design, enter its **Showcase website URL**, and use **Featured order** to prioritize it. Homepage cards open the full invitation website directly. The public catalog also supports template previews, and cards use uploaded artwork when available. Use a demo or an invitation approved for public display.

Set `APP_URL` to the public site origin for canonical links, metadata, and the sitemap. Optional contact settings are `SITE_WHATSAPP` for an international phone number, `SITE_INSTAGRAM_HANDLE` for a profile handle, and `SITE_CONTACT_EMAIL` for an address. The site renders direct links for configured channels.

The privacy and terms pages describe the platform’s default operation. Before publishing, review the wording alongside the operator’s business identity, data retention practices, and customer terms.

## Review

| Area | Result |
| --- | --- |
| Architecture | Laravel Blade renders marketing content and SEO metadata in the initial response. A public template detail page loads its React preview after the visitor requests it. Links and inquiry forms work without JavaScript. |
| Database | The site reads published catalog data and creates inquiries through the existing Leads module. Phase 10 needs no migration. |
| Security | Existing inquiry validation, CSRF protection, and rate limiting apply to the public form. Pages that render form state use private no-store caching. External contact URLs are derived from validated configuration. |
| Performance and scalability | Lists are paginated and template artwork is eager-loaded. The homepage uses responsive WebP images and self-hosted fonts. The sitemap streams canonical entries from the catalog. |
| Maintainability and code quality | Named routes and one availability scope keep the catalog, category pages, and sitemap consistent. The thumbnail and detail preview share existing media and renderer contracts. |
| Indexing | Marketing pages include canonical links, Open Graph, Twitter Cards, and JSON-LD. The sitemap contains marketing and enabled catalog pages. Invitation URLs remain accessible to crawlers so their noindex directives can be read. |

[Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [Google noindex guidance](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

## Homepage image

Generated using built-in ImageGen and encoded for the site as `public/images/wedding-hero.webp`, `public/images/wedding-hero-small.webp`, and `public/images/wedding-hero-share.jpg`.

> Photorealistic editorial photograph for the homepage of a refined digital wedding invitation studio. Vertical-ish 4:5 hero composition showing only the hands and midsections of a South Asian wedding couple in an intimate garden courtyard, holding a beautiful understated ivory invitation card with a blind embossed border but absolutely no letters or marks. Bride in warm ivory embroidered fabric with delicate henna, groom in a dark oxblood sherwani, subtly lit white roses, garden leaves and warm stone softly blurred behind. Natural late-afternoon window-like light, tactile fabric and paper, contemporary fine-art wedding photography, soft warm grade, cream, burgundy and muted moss tones. Focus on the stationery and hands around the center slightly lower, frame for responsive cropping. No readable text, logos, watermark, collage or UI.

## Verification checklist

The showcase migration and rollback, production build, and 5 PostgreSQL 18.6 feature tests with 400 assertions passed. Edge verified the direct showcase link, desktop and mobile navigation, on-demand animation, no-JavaScript submission, and sitemap exclusion.

- Open Home, Templates, Categories, category and template details, Contact, About, Privacy policy, and Terms and conditions.
- Check that disabled templates are excluded and that featured order and template artwork apply.
- Verify that the animated preview loads on request and that the fallback and inquiry form work without JavaScript.
- Submit a template inquiry and verify the lead, attached template, validation feedback, and success redirect.
- Inspect canonical, social, structured-data and robots output. Check that invitation and disabled template URLs are excluded from the sitemap.
- Check desktop and mobile navigation, the responsive hero asset, and form usability.

## Homepage redesign and website contact settings (16 November 2026)

The public homepage now uses an ivory, vermilion and olive stationery design, animated layered invitation artwork, the existing live showcase/category data, a process section, FAQs, and the existing inquiry form. Reduced-motion preferences disable animation. The hero names and date are explicitly illustrative.

Configure the public floating WhatsApp button in **Admin → Website** (`/admin/website`). Enter your WhatsApp number with country code and save. Spaces, parentheses and hyphens are normalized. Clearing the field hides the button and WhatsApp contact links across marketing pages. Stored settings override `SITE_WHATSAPP`; the environment value remains a fallback until the first save. No customer invitation RSVP settings are changed.

Deployment: run `php artisan migrate --force`, then `npm.cmd run build`. The settings table uses portable string/text columns. Settings endpoints require the existing authenticated, MFA-verified admin access; PUT requests also use CSRF protection and throttling.

Validation for this change: production TypeScript/Vite build passed; local SQLite migration applied; isolated SQLite feature suite passed (9 tests, 449 assertions), including unauthenticated/MFA access checks, number normalization and validation, public link updates, and clearing the button. Chrome desktop and 320px responsive views reviewed. PostgreSQL was not rerun for this update.

### Built-in template demos (18 November 2026)

Enabled published templates now appear on the homepage even when `showcase_url` is blank. The default showcase destination is `/templates/{slug}/demo`, rendered from the published version's sample data and excluded from indexing/sitemap. An explicit external HTTPS showcase URL still takes precedence. This supersedes the earlier requirement to enter an external URL for every homepage listing. Developer-supplied versioned SVG artwork is used when no uploaded artwork is available.


## WhatsApp greetings and Instagram DM

Admin → Configuration → Business & contact manages the WhatsApp number, general WhatsApp message, template WhatsApp message and Instagram DM link. The general message is used by floating icons and general contact buttons. Design order buttons use the template greeting with `{template_name}`, `{template_slug}`, `{price}` and `{preview_url}` substitutions; design name/slug, price (when set) and the public demo URL are always appended for identification. Messages are URL-encoded, with no private invitation or guest details included. Blank WhatsApp number disables WhatsApp links.

Instagram accepts `https://ig.me/m/USERNAME` or an HTTPS profile link `https://www.instagram.com/USERNAME/` (also without www; optional trailing slash). Profile links provide a browser fallback: visitors open the profile and select Message. Blank disables Instagram buttons. Links open an external conversation and never send messages automatically. Instagram app/login/account messaging settings affect availability; Meta currently documents that ig.me links are not supported on Instagram Web. Neither channel imports messages into admin Leads; inquiries submitted through the site form are stored there. No messaging API, access token or webhook is required for these outgoing links.
