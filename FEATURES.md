# Phase 7 feature flag management

Run `php artisan migrate` and `npm run build`. Use **Features** for global defaults, **Template feature overrides** in a template, or **Invitation feature overrides** in an invitation. Scoped settings offer Enable, Disable, and Inherit. Each row displays the effective result and the scope responsible for a denial.

| Global | Template | Invitation | Effective |
| --- | --- | --- | --- |
| Disabled | Any | Any | Disabled globally |
| Enabled | Disabled | Any | Disabled by template |
| Enabled | Enabled or inherited | Disabled | Disabled by invitation |
| Enabled | Enabled or inherited | Enabled or inherited | Enabled |

Template settings apply to all releases of that template. A flag controls feature availability. Content and the invitation's own RSVP channel settings still determine which controls appear. Existing settings and content stay stored when a flag hides them. Duplicating an invitation copies its invitation overrides into the draft.

The migration registers Bismillah, invitation message, parents, both duas, countdown, gallery, music, video, RSVP, Google Maps, family members, best compliments, and custom sections. The guest page enforces the flags for core content, [dynamic sections](SECTIONS.md), and [gallery, music, and video](MEDIA.md). Media delivery also checks the flags on direct requests.

## Review

| Area | Result |
| --- | --- |
| Architecture | A single server-side resolver serves the admin API, guest rendering, and RSVP intake. The React UI shows resolved policy returned by Laravel. |
| Database | A global feature table and two override tables use portable constraints and indexed scope keys. Inherit deletes a scoped override. Global defaults start enabled to preserve existing invitations. |
| Security and consistency | Admin routes require live MFA and RBAC. Writes require CSRF and scoped throttling. RSVP checks the current flag before validating and rechecks it with a shared policy lock in the submission transaction. Unknown or missing definitions fail closed. |
| Scalability and performance | Resolution joins applicable scopes in one indexed query. Guest reads resolve live values. Shared RSVP policy reads allow unrelated invitations to accept responses concurrently. |
| Maintainability and code quality | One precedence implementation drives every surface. The feature enum defines recognized keys, and migrations preserve the definition history. Test coverage includes inheritance, cross-scope denial, rendering, write gates, and copied overrides. |

## Verification checklist

The production build, PostgreSQL 18.6 migration and rollback, and 4 feature tests with 254 assertions passed. Edge verified changes at all three scopes and confirmed their effect on the guest invitation.

- Apply and roll back the feature migration on PostgreSQL.
- Verify invitation Enable cannot override Disable at either broader scope.
- Verify Inherit restores the broader setting and preserves saved content.
- Confirm each scope can be managed through the admin UI.
- Confirm hidden RSVP options disappear from guest HTML and direct submissions receive 404.
- Verify Maps and parents visibility and invitation overrides on duplicate drafts.
