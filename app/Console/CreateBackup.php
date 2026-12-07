<?php

namespace App\Console;

use App\Modules\Media\Infrastructure\MediaAsset;
use Aws\CommandInterface;
use Aws\S3\ObjectUploader;
use Illuminate\Console\Command;
use Illuminate\Database\Connection;
use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\Process\Process;
use Throwable;

final class CreateBackup extends Command
{
    protected $signature = 'backup:create';

    protected $description = 'Encrypt a database and uploads backup and send it to private offsite object storage';

    public function handle(): int
    {
        $stage = 'configuration';
        $workspace = null;

        try {
            if (! config('backup.enabled')) {
                $this->error('Backups are disabled. See BACKUPS.md.');

                return self::FAILURE;
            }

            $recipient = config('backup.recipient');
            $diskConfig = config('filesystems.disks.offsite-backups');
            if (! is_string($recipient) || ! str_starts_with($recipient, 'age1')
                || empty($diskConfig['bucket']) || empty($diskConfig['region'])
                || empty($diskConfig['key']) || empty($diskConfig['secret'])
                || (! empty($diskConfig['endpoint']) && parse_url($diskConfig['endpoint'], PHP_URL_SCHEME) !== 'https')) {
                throw new RuntimeException('Missing or invalid backup configuration.');
            }

            $mediaConfig = config('filesystems.disks.'.config('media.disk'));
            if (($mediaConfig['driver'] ?? null) !== 'local' || empty($mediaConfig['root'])) {
                throw new RuntimeException('A local media disk is required.');
            }

            $stage = 'acquiring the backup lock';
            $lock = Cache::lock('backup:create', 6 * 3600);
            if (! $lock->get()) {
                $this->warn('A backup is already running.');

                return self::FAILURE;
            }

            try {
                $stage = 'preparing the private staging directory';
                $id = now('UTC')->format('Ymd\THis\Z').'-'.bin2hex(random_bytes(8));
                $workspace = storage_path('app/private/backup-'.$id);
                File::ensureDirectoryExists($workspace, 0700, true);

                $stage = 'dumping the database';
                $database = $this->dumpDatabase(DB::connection(), $workspace);

                $stage = 'archiving the database and uploads';
                $mediaRoot = rtrim($mediaConfig['root'], '/\\');
                if (is_link($mediaRoot.DIRECTORY_SEPARATOR.'media')) {
                    throw new RuntimeException('Mount or configure the media root directly.');
                }
                if (! is_dir($mediaRoot.DIRECTORY_SEPARATOR.'media')) {
                    if (MediaAsset::query()->exists()) {
                        throw new RuntimeException('Media records exist but the upload directory is missing.');
                    }
                    $mediaRoot = $workspace;
                    File::makeDirectory($mediaRoot.DIRECTORY_SEPARATOR.'media', 0700);
                }

                $archive = $workspace.DIRECTORY_SEPARATOR.'backup.tar.gz';
                $this->runProcess(['tar', '-czf', $archive, '-C', $workspace, $database, '-C', $mediaRoot, 'media']);

                $stage = 'encrypting the archive';
                $encrypted = $archive.'.age';
                $this->runProcess([config('backup.age_binary'), '-r', $recipient, '-o', $encrypted, $archive]);
                File::delete([$archive, $workspace.DIRECTORY_SEPARATOR.$database]);

                $stage = 'uploading and verifying the encrypted archive';
                $key = 'invitation-hub/'.$id.'.tar.gz.age';
                $disk = Storage::disk('offsite-backups');
                $this->upload($disk, $key, $encrypted);
            } finally {
                try {
                    if ($workspace !== null && ! File::deleteDirectory($workspace)) {
                        throw new RuntimeException('Backup staging directory could not be removed.');
                    }
                } finally {
                    $lock->release();
                }
            }
        } catch (Throwable $exception) {
            // Storage and process exceptions may include credentials or server details.
            Log::error('Offsite backup failed.', ['stage' => $stage, 'type' => $exception::class]);
            $this->error('Backup failed while '.$stage.'. Check BACKUPS.md and the server configuration.');

            return self::FAILURE;
        }

        $this->info('Encrypted backup verified in object storage: '.$key);

        return self::SUCCESS;
    }

    private function dumpDatabase(Connection $connection, string $workspace): string
    {
        if ($connection->getDriverName() === 'sqlite') {
            $name = 'database.sqlite';
            $pdo = $connection->getPdo();
            $pdo->exec('VACUUM INTO '.$pdo->quote($workspace.DIRECTORY_SEPARATOR.$name));

            return $name;
        }

        if ($connection->getDriverName() !== 'pgsql') {
            throw new RuntimeException('Unsupported backup database driver.');
        }

        $name = 'database.dump';
        $settings = $connection->getConfig();
        $this->runProcess([
            config('backup.pg_dump_binary'), '--format=custom', '--no-password', '--no-acl',
            '--file='.$workspace.DIRECTORY_SEPARATOR.$name,
        ], [
            'PGHOST' => (string) ($settings['host'] ?? ''),
            'PGPORT' => (string) ($settings['port'] ?? '5432'),
            'PGDATABASE' => (string) $settings['database'],
            'PGUSER' => (string) $settings['username'],
            'PGPASSWORD' => (string) ($settings['password'] ?? ''),
            'PGSSLMODE' => (string) ($settings['sslmode'] ?? 'prefer'),
            'PGSSLROOTCERT' => $settings['sslrootcert'] ?? false,
            'PGSSLCERT' => $settings['sslcert'] ?? false,
            'PGSSLKEY' => $settings['sslkey'] ?? false,
        ]);

        return $name;
    }

    private function runProcess(array $command, array $environment = []): void
    {
        $process = new Process($command, base_path(), $environment, timeout: 3600);
        $process->disableOutput()->mustRun();
    }

    private function upload(AwsS3V3Adapter $disk, string $key, string $path): void
    {
        $stream = fopen($path, 'rb');
        if ($stream === false) {
            throw new RuntimeException('Cannot read the encrypted archive.');
        }

        try {
            $client = $disk->getClient();
            $bucket = $disk->getConfig()['bucket'];
            $omitAcl = static function (CommandInterface $command): void {
                unset($command['ACL']);
            };
            (new ObjectUploader($client, $bucket, $key, $stream, null, [
                'params' => ['ContentType' => 'application/octet-stream'],
                'before_upload' => $omitAcl,
                'before_initiate' => $omitAcl,
            ]))->upload();

            $metadata = $client->headObject(['Bucket' => $bucket, 'Key' => $key]);
            if ((int) $metadata['ContentLength'] !== filesize($path)) {
                throw new RuntimeException('The uploaded archive has an unexpected size.');
            }
        } finally {
            fclose($stream);
        }
    }
}
