<?php

namespace App\Logging;

use Monolog\LogRecord;
use Throwable;

final class RedactSensitiveLogs
{
    public function __invoke($logger): void
    {
        $logger->pushProcessor(function(LogRecord $record): LogRecord {
            $context=$this->clean($record->context);
            $message=$this->scrub($record->message);
            if(app()->isProduction()&&isset($record->context['exception']))$message='Application error; sensitive exception details omitted.';
            return $record->with(message:$message,context:$context,extra:$this->clean($record->extra));
        });
    }
    public function clean(array $values): array
    {
        foreach($values as $key=>$value){
            if(preg_match('/password|secret|token|authorization|cookie|api.?key|recovery.?code|two.?factor|^code$|^email$|^phone$|^mobile$/i',(string)$key))$values[$key]='[REDACTED]';
            elseif($value instanceof Throwable)$values[$key]=['class'=>$value::class,'code'=>$value->getCode()];
            elseif(is_array($value))$values[$key]=$this->clean($value);
            elseif(is_string($value))$values[$key]=$this->scrub($value);
            elseif(is_object($value))$values[$key]='[object '.$value::class.']';
        }return $values;
    }
    private function scrub(string $value): string
    {
        $value=preg_replace('/([?&](?:token|email|code|key|secret|password|signature)=)[^\s&#]+/i','$1[REDACTED]',$value);
        $value=preg_replace('/\bBearer\s+[^\s]+/i','Bearer [REDACTED]',$value);
        return preg_replace('/\b[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}\b/i','[EMAIL]',$value);
    }
}
