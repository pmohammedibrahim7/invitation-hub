# Phase 2 backend foundation

## Local setup

1. Install PHP 8.3 or later with PDO PostgreSQL and the extensions required by Composer. Install Composer and configure an empty PostgreSQL database.
2. Run `composer install`, copy `.env.example` to `.env`, and set the database credentials and application origin.
3. Run `php artisan key:generate`, `php artisan migrate`, and `php artisan identity:provision-operator`. Enter the operator password at the hidden interactive prompts.
4. Start the development server with `php artisan serve`. In production use HTTPS, set `APP_ENV=production`, `APP_DEBUG=false`, `SESSION_SECURE_COOKIE=true`, and retain `APP_KEY` securely across releases. Keep the process document root at `public/`.

The verified Composer lockfile has a PHP 8.3.16 resolution floor so the existing development installation can run it. PHP 8.5 remains the production target. See [admin setup](ADMIN.md) for the React frontend.

## Operator and session API

The admin sign-in screen links to password recovery. Configure a real mail transport in production. For local Laragon testing, point SMTP at Mailpit on `127.0.0.1:1025` and open its inbox at `http://127.0.0.1:8025`. Reset links expire after 30 minutes and can be used once. A reset keeps existing authenticator enrollment.

For local recovery without email, run `php artisan identity:reset-operator-password` in an interactive terminal. The command displays the operator email and accepts a new password of 12 to 72 printable ASCII characters at a hidden prompt.

Send `Accept: application/json`, preserve the session cookie, and send the current `X-CSRF-TOKEN` for writes. Read a fresh token from `GET /api/v1/csrf-token` after each login or logout transition. Browser requests should stay on the application origin.

| Action | Request |
| --- | --- |
| Start login | `POST /admin/login` with `email` and `password`. A `two_factor: true` response requires a challenge before administration. |
| Confirm password | `POST /admin/user/confirm-password` with `password`. Required for enrollment and factor management. |
| Begin initial enrollment | `POST /admin/user/two-factor-authentication`. Read the QR code at `GET /admin/user/two-factor-qr-code` and save the recovery codes from `GET /admin/user/two-factor-recovery-codes` before confirming. Treat both responses as credentials. |
| Confirm enrollment | `POST /admin/user/confirmed-two-factor-authentication` with `code` from the authenticator. Log out and sign in again to establish a verified session. |
| Complete an MFA login | `POST /admin/two-factor-challenge` with either `code` or `recovery_code`. |
| Read the current operator | `GET /api/v1/session`. Returns only operator ID, name, and email. Guests receive 401 and incomplete or unauthorized sessions receive 403. |
| End the session | `POST /admin/logout`. |

Fortify provides the authentication and MFA actions, including recovery-code rotation. Access checks require current account status, explicit `admin.access` permission, and session proof bound to the confirmed factor. The operator account is provisioned through the CLI. Retain the operator's recovery codes in secure offline storage. The React login and MFA screens are at `/admin/login`.

[Laravel authentication and Fortify](https://laravel.com/framework/docs/13.x/starter-kits)

## Review

| Area | Phase 2 result |
| --- | --- |
| Architecture | Identity commands, DTO, persistence and HTTP code live under `app/Modules/Identity`. Laravel's web middleware provides the same-origin session and CSRF boundary for the versioned JSON session endpoints. |
| Database | Identity and shared runtime migrations define portable keys, constraints and indexes for users, roles, permissions, sessions, cache and queues. Provisioning the first operator is transactional and guarded by the unique operator role. |
| Security | Password hashing, login throttling, MFA, CSRF, session rotation, cache controls on authentication responses and live permission checks are in the foundation. Server TLS configuration, audit persistence and security headers are tracked for later phases. |
| Scalability and performance | Shared session and rate-limit storage allow multiple application replicas. Permission checks use indexed joins and reflect revocations on the next request. Load and browser performance testing remain later work. |
| Maintainability and code quality | The first-party authentication package handles credential workflows. The application owns provisioning, access policy and the public shape of its JSON session response. Composer locks runtime and test dependencies. |

## Verification checklist

Phase 2 verification on PostgreSQL 18.6 and PHP 8.3.16 passed migration, rollback, and all three feature tests with 35 assertions.

- Apply and roll back both migrations on a disposable PostgreSQL database.
- Run `php vendor/bin/phpunit` with PostgreSQL connection variables pointing to an isolated database whose name ends in `_test`. This suite refreshes the target schema.
- Check operator provisioning, repeat provisioning, failed login, CSRF protection, throttling, initial MFA enrollment, recovery-code use, and permission revocation.
- During Phase 3, verify browser cookie behavior and the full login, enrollment and recovery-code flows through the React screens.
