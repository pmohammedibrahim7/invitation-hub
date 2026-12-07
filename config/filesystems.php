<?php

return [
    'disks' => [
        'offsite-backups' => [
            'driver' => 's3',
            'key' => env('BACKUP_S3_KEY'),
            'secret' => env('BACKUP_S3_SECRET'),
            'region' => env('BACKUP_S3_REGION'),
            'bucket' => env('BACKUP_S3_BUCKET'),
            'endpoint' => env('BACKUP_S3_ENDPOINT'),
            'visibility' => 'private',
            'use_path_style_endpoint' => true,
            'request_checksum_calculation' => 'when_required',
            'response_checksum_validation' => 'when_required',
            'http' => ['connect_timeout' => 10, 'timeout' => 120],
        ],
        'media-local' => [
            'driver' => 'local',
            'root' => env('MEDIA_LOCAL_ROOT', storage_path('app/private/media-files')),
            'visibility' => 'private',
            'throw' => true,
        ],
    ],
];
