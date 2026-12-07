# Invitation Hub backups

The `backup:create` command backs up PostgreSQL and the local private upload disk. It also supports SQLite for local restore drills. Database rows include invitation URLs and content, leads, RSVPs, catalog settings, and admin accounts. The archive includes the private `media/` directory with uploaded files and generated variants. Object-backed live media needs its own backup setup before switching `MEDIA_DISK`.

## Set up on Oracle Cloud

1. Install `age`, `tar`, and the PostgreSQL client tools on the VM. Use a `pg_dump` client compatible with the database server, preferably the same major version. The Laravel CLI and cron user need database read access, including sequences, and read access to the private uploads. Keep Laravel storage on an encrypted volume with space for the database dump, compressed archive, and encrypted copy during a run. The working directory is under `storage/app/private/`. A regularly failed run or forced shutdown can leave a `backup-*` directory there. Remove stale directories after confirming no backup is running.
2. On a trusted computer outside the VM, run `age-keygen -o invitation-hub-backup.key`. Store that private key securely off the VM, with a second protected copy. Paste only the `age1…` public recipient into `BACKUP_AGE_RECIPIENT`. [age key generator](https://github.com/FiloSottile/age/blob/main/doc/age-keygen.1.ronn)
3. Create a private Standard Object Storage bucket. Create an OCI Customer Secret Key for a dedicated IAM identity scoped to that bucket. The job needs to upload objects (including multipart uploads) and read object metadata to verify the size. Set the access key and secret as `BACKUP_S3_KEY` and `BACKUP_S3_SECRET`, and set `BACKUP_S3_REGION` and `BACKUP_S3_BUCKET`. For OCI, set `BACKUP_S3_ENDPOINT` to the path-style S3 endpoint for your namespace and region, such as `https://<namespace>.compat.objectstorage.<region>.oci.customer-oci.com`. [OCI S3 endpoint setup](https://docs.oracle.com/en-us/iaas/Content/Object/Tasks/s3compatibleapi.htm) · [OCI Customer Secret Keys](https://docs.oracle.com/en-us/iaas/Content/Identity/access/working-with-customer-secret-keys.htm)
4. Configure bucket lifecycle expiration to limit how long deleted customer data and older backups remain recoverable. Start with a seven-day rolling window if it matches your approved retention policy and recovery needs. If bucket versioning is enabled, expire previous versions as well. Set an abort rule for unfinished multipart uploads. A bucket in the same Oracle account survives VM loss, but access to it still depends on that account. Keep a protected copy outside that account if you need to recover from an account suspension. [OCI lifecycle and multipart uploads](https://docs.oracle.com/en-us/iaas/Content/Object/Tasks/managingobjects.htm)
5. Save the deployed release identifier and keep a separate encrypted copy of the production `APP_KEY` and deployment settings. The backup deliberately excludes `.env`, credentials, application source, build artifacts, and logs. The original `APP_KEY` is required to decrypt stored application secrets after a restore. Keep the corresponding build so versioned invitation renderers can be redeployed.
6. Set `BACKUP_ENABLED=true` and run the commands below as the app's CLI user. Confirm the new object exists in the private bucket, complete the restore drill, then monitor for a missing daily backup. The command exits nonzero on failure and logs a sanitized failure stage for enabled backups.

```bash
php artisan config:cache
php artisan backup:create
php artisan schedule:list
```

The default backup starts at 21:30 UTC (03:00 IST the following day). Change `BACKUP_TIME_UTC` to choose another time. Run Laravel's existing scheduler every minute under the runtime user. If it is already configured for invitation cleanup, use the same entry.

```cron
* * * * * cd /path/to/invitation-hub && /usr/bin/php artisan schedule:run
```

## Restore drill and server migration

1. Download a recent `.tar.gz.age` object on a trusted machine with the recovery key. Use a private working directory on encrypted storage. Decrypt and extract the archive there.

   ```bash
   umask 077
   mkdir restored
   age --decrypt -i /secure/path/invitation-hub-backup.key -o backup.tar.gz backup.tar.gz.age
   tar -xzf backup.tar.gz -C restored
   ```

2. Restore into a **new, empty database** using its owner or migration role. The archive does not provision PostgreSQL roles or grants. Reapply the runtime role's required privileges before starting the app. If the archive contains `database.sqlite`, point a disposable local instance at the restored file instead.

   ```bash
   pg_restore --exit-on-error --single-transaction --no-owner --no-privileges \
     --dbname=invitation_hub_restore restored/database.dump
   ```

3. Place `restored/media/` inside the new instance's `MEDIA_LOCAL_ROOT` (default `storage/app/private/media-files`), with permissions for the app and its media worker. Deploy the matching code and frontend build, configure the original `APP_KEY`, and run `php artisan catalog:verify-renderers`.
4. Before serving a restored production database, apply the site's current privacy settings and run `php artisan privacy:purge-weddings` and `php artisan privacy:prune`. Confirm wedding cleanup is enabled if it was in use before the restore. Reconcile any later erasure requests and invitation disables with records from after the backup. Invalidate restored admin sessions before reopening production. Check that a sample invitation URL still resolves and its uploaded media renders. Remove the decrypted working files after use.

The daily snapshot dumps the database first and archives media afterwards. During normal use, an upload or deletion can happen between those steps. For the final migration backup, temporarily pause web writes, queue workers, and scheduled cleanup so the database and media agree, then run `php artisan backup:create`. Keep the existing hostname when switching DNS to the new server.
