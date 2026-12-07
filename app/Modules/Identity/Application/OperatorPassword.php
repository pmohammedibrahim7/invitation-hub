<?php

namespace App\Modules\Identity\Application;

final class OperatorPassword
{
    public const MIN_LENGTH = 12;

    public const MAX_LENGTH = 72;

    public const REQUIREMENTS = '12 to 72 printable ASCII characters';

    public static function rules(): array
    {
        return [
            'required',
            'string',
            'regex:/\A[\x20-\x7E]{'.self::MIN_LENGTH.','.self::MAX_LENGTH.'}\z/',
            'confirmed',
        ];
    }
}
