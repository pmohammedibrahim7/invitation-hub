<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

final class PublicHttpsUrl implements ValidationRule
{
    public function validate(string $attribute,mixed $value,Closure $fail): void
    {
        if(!is_string($value))return;
        $parts=parse_url($value);$host=strtolower(rtrim($parts['host']??'','.'));
        if(($parts['scheme']??'')!=='https'||isset($parts['user'])||isset($parts['pass'])||isset($parts['port'])
            ||!filter_var($host,FILTER_VALIDATE_DOMAIN,FILTER_FLAG_HOSTNAME)||!str_contains($host,'.')
            ||filter_var(trim($host,'[]'),FILTER_VALIDATE_IP)||preg_match('/(?:^|\.)(?:localhost|local|internal|test|invalid|example|onion)$/i',$host)
            ||preg_match('/[\x00-\x20\\\\]/',$value))$fail('Use an HTTPS link to a public website without credentials or a custom port.');
    }
}
