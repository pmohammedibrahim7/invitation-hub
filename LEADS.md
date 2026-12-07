# Phase 4 lead management

Open `/admin/leads` as the operator. Create leads, filter by status, open contact details, edit follow-up information, or confirm deletion. Apply the new migration with `php artisan migrate` and rebuild the admin bundle with `npm run build`.

The public inquiry endpoint is `POST /api/v1/inquiries`. Use the same-origin session cookie, `Accept: application/json`, and a token from `GET /api/v1/csrf-token`. Send `name` and at least one of `mobile`, `whatsapp`, or `email`. Supported optional fields are `wedding_date` in YYYY-MM-DD format, `interested_template`, `template_id` for an enabled catalog template, and `message`. A successful request creates a New lead and returns a generic confirmation. The public inquiry form is scheduled for Phase 10.

## Review

| Area | Result |
| --- | --- |
| Architecture | The Leads module owns inquiry intake, validation, lead records and counts. Admin APIs are under `/api/v1/admin/leads`. |
| Database | The portable migration adds `leads`, with indexes for status and date ordering. An interested template is stored as the submitted name until the catalog introduces template records. |
| Workflow | Admins manage New, Contacted, and Closed statuses. Convert to invitation creates or reopens a draft and marks the lead Converted in the same transaction. Converted records are protected from ordinary update and deletion. |
| Security and consistency | Admin reads and writes require live MFA and RBAC. Writes use CSRF and throttling. Public submissions ignore admin-owned fields and return no lead data. Revision checks prevent lost updates and stale deletion across tabs. |
| Performance and scalability | Lists use 25-row pagination and omit contact details. One grouped query computes both lead counters. The lead editor is loaded only on the Leads page. |
| Maintainability and code quality | The endpoints share one field contract and status enum. Template linking, conversion, and audit persistence remain in their scheduled modules. |

## Verification checklist

The production build, PostgreSQL 18.6 migration and rollback, and 4 feature tests with 104 assertions passed. Edge verified lead creation, viewing, status editing, dashboard counters, and deletion at a 375-pixel viewport.

- Apply and roll back the lead migration on disposable PostgreSQL.
- Submit an inquiry with an alternative contact method. Verify validation, CSRF, rate limits, and restricted response data.
- Create a lead in admin, view its details, change its status, filter the list, and delete it.
- Verify dashboard totals and the New count after a status change.
- Verify unauthorized requests and stale update and deletion conflicts.
