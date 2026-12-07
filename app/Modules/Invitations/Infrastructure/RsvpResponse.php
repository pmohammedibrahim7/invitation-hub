<?php

namespace App\Modules\Invitations\Infrastructure;

use Illuminate\Database\Eloquent\Model;

final class RsvpResponse extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = ['privacy_notice_version','privacy_consented_at','submission_token', 'guest_name', 'attending', 'guest_count', 'message'];

    protected $hidden = ['submission_token'];

    protected function casts(): array
    {
        return ['attending' => 'boolean', 'guest_count' => 'integer'];
    }
}
