# Phase 9 media management

Run `composer install`, `php artisan migrate`, and `npm run build`. The PHP runtime needs Fileinfo and GD with JPEG, PNG, and WebP. The media worker needs FFmpeg and FFprobe with the option to encode H.264, AAC, MP3, and WebP. Set `MEDIA_FFMPEG` and `MEDIA_FFPROBE` if the worker cannot find those programs on its path. Configure the web server, PHP `post_max_size`, and PHP `upload_max_filesize` to accept the media request sizes used by the operator. [FFmpeg downloads](https://ffmpeg.org/download.html)

Run `php artisan queue:work --queue=media --timeout=300` under a process manager in production. Use a shared cache driver for worker locks. The database queue defaults to a 330-second retry window. Set a retry or visibility window above 300 seconds for other queue drivers. Run the scheduler to execute daily pruning. [Laravel queues](https://laravel.com/framework/docs/13.x/queues) · [Laravel scheduling](https://laravel.com/framework/docs/13.x/scheduling)

## Operator workflow

1. In **Media**, upload a file with a label. Wait for **Ready** before attaching it. A failed item can be retried, replaced by a new upload, or deleted.
2. In a template, open **Template artwork** and select a thumbnail or preview image. Each placement takes one image.
3. In an invitation, open **Invitation media** to add couple photos, a gallery, music, video, or a social preview image. Couple and gallery images can be reordered. Social images appear with the **Custom text** sharing mode.
4. Preview the invitation. Gallery, music, and video honor their feature flags. Audio and video use guest-initiated playback. Disabling the invitation blocks new requests to its asset URLs.

Uploads accept JPEG, PNG, and WebP up to 8 MiB, supported audio up to 24 MiB, and supported video up to 48 MiB. Audio is limited to ten minutes and video to three minutes. Attachments have a maximum of 500 assets per multi-image placement. Labels are visible to operators. Guest pages use placement-specific image descriptions.

## Storage and cleanup

- `MEDIA_DISK=media-local` stores files privately on the server. Set `MEDIA_LOCAL_ROOT` to use a mounted volume. For multiple replicas, mount the same private storage for web and worker processes, or use a shared object store.
- `MEDIA_DISK=s3` uses a private S3-compatible bucket. Configure the Laravel disk with `AWS_BUCKET`, region and credentials, and set `AWS_ENDPOINT` and path-style addressing where required. S3 reads forward byte ranges. Object writes rely on the bucket's private access configuration. [Laravel file storage](https://laravel.com/framework/docs/13.x/filesystem)
- To move disks, pause uploads and media workers, copy the existing keys, compare processed file checksums to the variant manifest, switch the disk settings, and verify existing public links. Keep the original files until the migration is verified. For rollback after writes resume, reconcile the destination writes first.
- `php artisan media:prune --dry-run` previews orphan cleanup. The scheduled command removes eligible unreferenced assets after `MEDIA_ORPHAN_RETENTION_DAYS`, which defaults to 30. Referenced files remain protected. `php artisan media:recover-pending` requeues older pending assets after a queue interruption.

## Review

| Area | Result |
| --- | --- |
| Architecture and portability | The media module owns uploads, processing, logical object keys, attachments, and guarded delivery. URLs stay stable across a local volume or object-store move. |
| Database | The migration adds media assets and ordered template and invitation attachment tables. Foreign keys and locked reference checks protect files in use. Invitation duplication reuses referenced assets. |
| Security and consistency | Admin operations require MFA, RBAC, CSRF, and write limits. Quarantined originals stay private. The worker validates format and dimensions, re-encodes media, and exposes only ready variants. Guest requests recheck invitation visibility, attachment scope and feature policy. |
| Performance and scalability | Images have responsive WebP and JPEG share variants. FFmpeg creates optimized MP3 and MP4 output and a video poster. Delivery streams bounded chunks and supports single byte ranges. Processing runs off the request path. |
| Maintainability and quality | Configurable binaries and storage isolate deployment differences. Queue retries and cleanup retain recoverable state. Run FFmpeg workers with limited filesystem access and CPU and memory limits. |

## Verification checklist

The production build, PostgreSQL 18.6 migration and rollback, and 4 feature tests with 349 assertions passed. Edge exercised queued image, audio, and video processing with GD and FFmpeg, template and invitation attachments, poster delivery, byte ranges, and access revocation. The tests used private local storage. Live S3-compatible bucket verification remains a deployment check.

- Apply and roll back the media migration on PostgreSQL.
- Upload valid files and confirm spoofed files are rejected. Check that pending and original files cannot be served.
- Confirm image renditions, audio and video processing, posters, and byte-range responses.
- Attach media in the template and invitation editors. Confirm the social preview and duplicate behavior.
- Disable a feature or invitation and re-request the same asset route. Verify attachment and authentication checks.
- Verify referenced files are protected and expired orphaned files are pruned. Rehearse storage migration against the intended destination before a production cutover.
