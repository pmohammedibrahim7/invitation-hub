# Phase 3 administration

## Start the admin application

Complete [backend setup](BACKEND.md), including operator provisioning. Run `npm ci` and `npm run build` with Node 22.12 or later, then run `php artisan serve` and open `/admin` on the displayed origin. For hot reload, run `npm run dev` alongside Laravel.

The first sign-in guides the operator through password confirmation, authenticator enrollment, and offline recovery-code storage. After enrollment, sign in again with a TOTP or recovery code. Sign out from the sidebar.

## Access management

- **Users** edits the sole operator's name, email, and role assignments. The built-in operator role is always retained.
- **Roles** manages custom roles and assigns permission definitions to them. Remove a role's user assignment before deletion.
- **Permissions** manages custom permission definitions. Keys remain fixed after creation. A key takes effect when application code checks it. Remove role references before deletion.
- The built-in `operator` role and `admin.access` permission are protected. The administration API requires authenticated MFA, the live access permission, and CSRF protection for writes. Writes additionally require recent password confirmation.

## Review

| Area | Result |
| --- | --- |
| Architecture | Laravel owns authentication, authorized routes and the Blade application shell. Vite serves a same-origin React admin client using the existing JSON session contract. Server-rendered public pages remain planned for the public website. |
| Database | Phase 2 identity and pivot tables serve the new workflows. Phase 3 does not require a migration. Access writes serialize on the operator row and update related state transactionally. |
| Security | Access mutations use server validation, password confirmation, live MFA/RBAC, CSRF and throttling. Built-in access cannot be removed from the sole operator by the management endpoints. |
| Performance and scale | Sign-in and authenticated workspaces load as separate JavaScript chunks. Access reads eager-load role permissions. The administration lists target the single-operator launch and currently load the full RBAC catalog. |
| Maintainability and quality | TypeScript checks run before bundling. The API integration suite covers lockout protections, assignments, CRUD, MFA and permission revocation. |
| Dashboard and remaining work | The Leads, Templates, and Invitations modules now provide all five dashboard counts. Application-wide auditing and accessibility and load baselines remain in their scheduled phases. |

## Testing checklist

Verified the production build, 3 PostgreSQL 18.6 feature tests with 65 assertions, and an Edge run covering first-time enrollment, recovery-code sign-in, dashboard navigation, permission and role creation, assignment, 375-pixel layout, and logout.

- Build the production bundle and verify the login page from Laravel using the built assets.
- Exercise first-time MFA enrollment, recovery-code sign-in, logout, and redirect from a protected page.
- Create, edit, and delete custom permissions and roles. Assign and remove a role from the operator. Verify built-in and in-use records are protected.
- Confirm that an unauthenticated request receives 401, a session without access receives 403, and a write without recent password confirmation receives 423.
- Check the admin layout at desktop and mobile widths, including keyboard access and form errors.
## Browser tab icon and admin address

Open **Configuration → Business & branding → Site favicon** to upload or remove the site's tab icon. It accepts PNG, JPEG or WebP up to 1 MiB and stores a normalized square PNG in the database, so it follows database backups to another server.

Set `ADMIN_PATH` in the server's `.env` to change the admin login and dashboard address. Use a single lowercase segment beginning with a letter, with letters, digits and hyphens. For example, `ADMIN_PATH=studio-example` makes the login URL `/studio-example/login`. If unset, the default is `/admin/login`. After changing it, run `php artisan route:clear` and `php artisan config:cache` from the release directory. Existing password reset links use their original paths. Request a fresh link after the change. Keep using two-factor authentication, since the URL itself provides no authentication.

