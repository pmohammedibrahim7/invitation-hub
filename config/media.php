<?php

return [
    'disk' => env('MEDIA_DISK', 'media-local'),
    'ffmpeg' => env('MEDIA_FFMPEG', 'ffmpeg'),
    'ffprobe' => env('MEDIA_FFPROBE', 'ffprobe'),
    'retention_days' => (int) env('MEDIA_ORPHAN_RETENTION_DAYS', 30),
];
