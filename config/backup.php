<?php

return [
    'enabled' => env('BACKUP_ENABLED', false),
    'time' => env('BACKUP_TIME_UTC', '21:30'),
    'recipient' => env('BACKUP_AGE_RECIPIENT'),
    'age_binary' => env('BACKUP_AGE_BINARY', 'age'),
    'pg_dump_binary' => env('BACKUP_PG_DUMP_BINARY', 'pg_dump'),
];
