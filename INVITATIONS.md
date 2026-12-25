# Phase 6 invitation management

Apply the invitation migration with `php artisan migrate` and build both browser entry points with `npm run build`. Enable a template with a published version, then open `/admin/invitations` as the operator. Use `APP_URL` to set the HTTPS origin used in copied links and social metadata.

- Create a draft by selecting a template version and entering the couple's details. A lead's **Convert to invitation** link prefills the wedding date and selects the newest compatible version of its linked template when available.
- Preview the draft in the authenticated admin view. Publish to enable the link, then use **Copy link**. Disabling makes the link return 404. Re-enabling restores the same URL.
- Duplicate copies the current content and version pin into a new draft with a new URL. Guest responses stay with the original.
- Choose call, WhatsApp, and form RSVP independently. Call and WhatsApp require the contact name and an international-format phone number. View and paginate form submissions from **RSVP responses**.
- Select names and date, generic text, or custom text for social previews. The default uses the groom's name, bride's name, and wedding date. Shared previews may be cached by third parties.

## Review

| Area | Result |
| --- | --- |
| Architecture and rendering | The Invitations module owns admin workflows, version pins, guest pages, and form submissions. Laravel renders initial content and metadata. The browser loads the pinned React renderer as a progressive enhancement. RSVP works as a standard HTML form. |
| Database | The migration adds invitations, RSVP responses, and a lead conversion foreign key. Invitation details, RSVP configuration and sharing settings use versioned JSON. Indexed foreign keys and status fields support access and counts. |
| Consistency | A lead lock makes conversion retry-safe. Invitation revisions guard admin writes. The RSVP transaction checks current visibility and form configuration and deduplicates tokens per invitation. |
| Security and privacy | Admin operations require live MFA and RBAC. Guest links carry 128-bit random IDs, noindex, and private no-store responses. RSVP uses CSRF, scoped rate limits, bounded fields, and a generic acknowledgement. Guest data is visible only to authorized admins. |
| Performance and scalability | Separate admin and guest browser entry points, a dynamically imported renderer, paginated lists, and ID and status indexes keep request and bundle work bounded. Guest HTML uses live visibility checks. |
| Maintainability and code quality | Stable renderer release IDs and invitation URLs are independent of mutable catalog settings. The server validates data before rendering or saving it. |
| Feature flags and indexing | Scoped flags apply to the public projection and RSVP write gate. Use the [dynamic section editor](SECTIONS.md) for additional content and the [media panel](MEDIA.md) for photos, music, video, and social-preview images. The [public catalog sitemap](WEBSITE.md) excludes invitation URLs. |

## Verification checklist

The production build, PostgreSQL 18.6 migration and rollback, and 4 feature tests with 192 assertions passed. Edge verified conversion, authenticated preview, publication, RSVP without JavaScript, admin response viewing, disable and re-enable with the original URL, duplication, and dashboard counts.

- Apply and roll back the invitation migration on PostgreSQL.
- Convert a lead twice and confirm both requests return the same draft.
- Verify a private draft preview, stable template version, and mobile guest page.
- Publish, disable and re-enable a link. Check noindex on success and error responses and inspect default, generic and custom metadata.
- Submit and repeat an RSVP, decline without a party size, check guest privacy and the admin response list, and verify disabling the form blocks submissions.
- Verify draft duplication and the Total Invitations and Active Invitations dashboard counts.


## Five-step authoring, optional images and expiry (29 November 2026)

The New invitation and Edit invitation screens share a five-step wizard: Design & people, Events & content, Photos, RSVP & style, Review & save. Event/content blocks are collapsible and show guest visibility. Field-level explanations distinguish the main countdown date, individual event details, section order, supported photo areas and sharing previews. Final submission creates a private draft; publication is a separate action. The list includes View, Edit, Disable/Enable and Delete actions. Edit links use `/admin/invitations?invitation=ID&mode=edit`, with the list hidden while editing.

Draft input and File objects live only in React/DOM memory. Next/Back validate the active step without posting, uploading or creating database records. Reopening/reloading starts fresh. Known old invitation-draft keys are cleared on entry; other browser settings are preserved. Final validation includes every step before sending. Cancel/reload discards selected files; no invitation draft uses localStorage or sessionStorage.

Optional JPG/PNG/WebP uploads accept at most 10 MiB per image, 8192px per side and 12 megapixels. Limits are four couple images, ten gallery images and one social image per submission, with a 40 MiB aggregate cap. Client decode/size checks complement backend file/MIME/decode/dimension checks. Existing media image upload and processing limits are now also 10 MiB. RequestSafety allows a bounded 42 MiB envelope only on invitation/create-edit/lead-conversion routes; normal writes retain their smaller request cap. Servers need `upload_max_filesize >= 10M`, `post_max_size >= 42M`, enough `max_file_uploads` and corresponding reverse-proxy limits. The local PHP configuration already supports these sizes.

Final submissions with files use authenticated CSRF-protected multipart requests; edits use PUT method override and revision checks. Text and pending private media rows/attachments are saved in one transaction, then the existing media queue processes safe variants after commit. Failed saves remove newly written source files; validation failures do not create invitations or media. Image writes additionally require `media.upload` and `media.manage`. New photos append to couple/gallery; a supplied social photo replaces its slot. Existing photos can be removed/reordered under Invitation media. The photo gallery still respects section and feature availability. A worker must run `php artisan queue:work --queue=media --sleep=1 --tries=3 --timeout=300`; failed images remain manageable in Media.

Website invitation links, guest media and RSVP submissions expire three calendar months after the final enabled event day ends (also including the main date), in the invitation time zone. Short destination months clamp to their last valid date. Guest expiry is enforced on access even with cleanup disabled; authenticated previews remain available. Scheduled cleanup uses the same website deadline and preserves legal holds privately. Card documents and inquiry-only records keep their previous seven-day retention. No live cleanup was run during implementation.

Delete requires the separate `invitations.delete` permission installed for the owner by migration 000019. The UI confirms permanent deletion; the server checks revision and legal holds, deletes invitation/RSVP/feature/attachment rows, disconnects linked leads and queues media for reference-aware cleanup. Shared media is preserved by existing reference checks. Disabling a draft is supported without publishing it.

Validation: `node scripts/verify-invitation-wizard.mjs` exercises the actual React wizard in a DOM runtime (step validation, no Next/Back saves/uploads, memory retention, final-only save, optional photos and fresh reopen). `InvitationWizardTest` covers multipart images, 10 MiB boundaries, permissions, revision/hold protections and month-aware guest/RSVP expiry. Full backend and existing form/authoring checks remain applicable.


## Event dates, required markers and public pagination (29 November 2026)

New or changed main wedding and event dates/times cannot be in the past. Browser date pickers use the invitation time zone; same-day time pickers start at the current minute. Backend checks independently enforce the same rule. Existing historical date/time values can remain unchanged while names/content are corrected. Editing a historical event date/time or its time zone requires a valid current/future schedule. Stale dates in template starter events are cleared in the admin choices response, without modifying published template defaults or saved invitations. Public enquiry dates use Asia/Kolkata. Card final-event dates also reject new past dates.

Forms use a red required asterisk and a short legend. Optional labels and the generic highlighted-field summary are removed from public enquiry forms; individual accessible validation errors remain. Invalid input borders and focus rings have zero outline offset. Contact methods remain a required group: provide at least one, rather than requiring every email/telephone input.

Website-template final prices have a ₹599 minimum. Blank prices default to ₹599, catalog validation blocks lower prices, and migration 000035 raises existing lower prices while leaving card-design prices and higher website-template prices unchanged. Public template pagination includes numbered links, an active-page state, bounded ellipses and previous/next controls; filter query parameters remain attached. `verify-public-pagination.mjs`, form validation checks and `EventDateAndPricingTest` cover these rules.
