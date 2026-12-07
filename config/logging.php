<?php

$tap=[App\Logging\RedactSensitiveLogs::class];
$level=env('LOG_LEVEL',env('APP_ENV')==='production'?'warning':'debug');
return [
    'default'=>env('LOG_CHANNEL','daily'),
    'deprecations'=>['channel'=>'null','trace'=>false],
    'channels'=>[
        'stack'=>['driver'=>'stack','channels'=>explode(',',env('LOG_STACK','daily')),'ignore_exceptions'=>false,'tap'=>$tap],
        'daily'=>['driver'=>'daily','path'=>storage_path('logs/laravel.log'),'level'=>$level,'days'=>14,'permission'=>0600,'replace_placeholders'=>true,'tap'=>$tap],
        'single'=>['driver'=>'single','path'=>storage_path('logs/laravel.log'),'level'=>$level,'permission'=>0600,'replace_placeholders'=>true,'tap'=>$tap],
        'stderr'=>['driver'=>'monolog','level'=>$level,'handler'=>Monolog\Handler\StreamHandler::class,'with'=>['stream'=>'php://stderr'],'tap'=>$tap],
        'null'=>['driver'=>'monolog','handler'=>Monolog\Handler\NullHandler::class],
        'emergency'=>['path'=>storage_path('logs/laravel.log')],
    ],
];
