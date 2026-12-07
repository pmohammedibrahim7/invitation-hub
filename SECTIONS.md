# Phase 8 dynamic invitation sections

Open an invitation in `/admin/invitations` and choose **Edit sections**. Add sections by type, fill in their content, and use **Move up** or **Move down** to set the guest display order. Save the section list, then use **Preview invitation**.

The editor supports Bismillah and both duas with Arabic and meaning, invitation messages, Nikah, Walima and reception details, countdowns, family member lists, best compliments, and titled custom sections. Enter names one per line. Event times use the invitation’s time zone. The countdown uses the invitation date and time, or local midnight if the time is empty.

The section list appears after the core wedding and parent details and before RSVP. Global, template, and invitation feature settings control sections with associated flags. The list retains content when a flag hides it. Add gallery, video, and music in the [invitation media panel](MEDIA.md).

## Review

| Area | Result |
| --- | --- |
| Architecture | The section catalog defines field contracts and feature associations. React builds the editor from those definitions. Laravel renders the allowed sections in saved order. |
| Database | Sections use the existing invitation JSON document with a stable ID, section type, payload version, and validated payload per item. Phase 8 requires no migration. Older invitations without a section list use an empty list. |
| Consistency | Section saves use the same invitation revision as core edits. Core edits preserve saved sections. Multiple entries and custom sections use arrays subject to the request byte budget. |
| Security | The operator API requires live MFA, RBAC, CSRF, and rate limiting. Validation rejects unknown fields, duplicate IDs, unsupported versions, and requests over 256 KiB. Blade escapes guest content. |
| Performance | Text and event sections render in the initial HTML. The countdown progressively enhances the server-rendered date, using one browser timer for all countdowns. |
| Maintainability and code quality | Add a section by defining its input contract, feature association, and guest view. When introducing a payload version, retain readers for existing stored versions. |

## Verification checklist

The production build and 4 PostgreSQL 18.6 feature tests with 295 assertions passed. Edge verified authoring, ordering, guest HTML with JavaScript disabled, and the enhanced countdown.

- Add, re-order, save, reopen, and remove sections.
- Verify Arabic direction, plain-text escaping, repeatable names, and event dates in guest HTML.
- Check that turning off a flag hides the section and re-enabling it restores saved content.
- Verify editor revision conflicts, section size limits, and rejection of invalid payloads.
- Confirm the wedding date remains available without JavaScript and the countdown updates with JavaScript.
