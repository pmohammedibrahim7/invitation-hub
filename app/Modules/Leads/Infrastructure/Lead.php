<?php

namespace App\Modules\Leads\Infrastructure;

use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Leads\Domain\LeadStatus;
use App\Modules\Leads\Domain\PaymentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Lead extends Model
{
    protected $fillable = [
        'card_design_id', 'privacy_notice_version', 'privacy_consented_at', 'name', 'mobile', 'whatsapp', 'email', 'wedding_date', 'interested_template', 'template_id', 'message', 'status', 'payment_status', 'source', 'source_details',
    ];

    protected $attributes = ['status' => 'new', 'payment_status' => 'not_paid', 'revision' => 1];

    protected $appends = ['reference'];

    public function getReferenceAttribute(): string
    {
        return 'IHL'.str_pad((string) $this->getKey(), 6, '0', STR_PAD_LEFT);
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(Invitation::class);
    }

    protected function casts(): array
    {
        return ['status' => LeadStatus::class, 'payment_status' => PaymentStatus::class, 'revision' => 'integer', 'wedding_date' => 'immutable_date:Y-m-d'];
    }
}
