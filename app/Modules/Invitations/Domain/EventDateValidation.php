<?php

namespace App\Modules\Invitations\Domain;

use Carbon\CarbonImmutable;

final class EventDateValidation
{
    public static function check(array $content,array $original,$validator,string $prefix='content.'):void
    {
        try{$now=CarbonImmutable::now($content['timezone']??'Asia/Kolkata')->startOfMinute();}catch(\Throwable){return;}
        $check=function($date,$time,$oldDate,$oldTime,string $dateKey,string $timeKey)use($now,$validator,$content,$original){
            if(!$date)return;
            if($date===$oldDate&&$time===$oldTime&&($content['timezone']??'Asia/Kolkata')===($original['timezone']??'Asia/Kolkata'))return;
            try{$parsed=CarbonImmutable::createFromFormat('!Y-m-d H:i',$date.' '.($time?:'23:59'),$now->timezone);}catch(\Throwable){return;}
            if($date<$now->toDateString())$validator->errors()->add($dateKey,'Choose today or a future event date.');
            elseif($time&&$parsed->lt($now))$validator->errors()->add($timeKey,'Choose a time that has not passed in the event time zone.');
        };
        if($prefix==='content.')$check($content['wedding_date']??null,$content['wedding_time']??null,$original['wedding_date']??null,$original['wedding_time']??null,'content.wedding_date','content.wedding_time');
        $old=collect($original['sections']??[])->keyBy('id');
        foreach($content['sections']??[] as $index=>$section){
            if(!in_array($section['type']??'', ['event','nikah','walima','reception'],true))continue;
            $payload=$section['payload']??[];$previous=$old->get($section['id']??'')['payload']??[];
            $check($payload['date']??null,$payload['time']??null,$previous['date']??null,$previous['time']??null,$prefix.'sections.'.$index.'.payload.date',$prefix.'sections.'.$index.'.payload.time');
        }
    }
}
