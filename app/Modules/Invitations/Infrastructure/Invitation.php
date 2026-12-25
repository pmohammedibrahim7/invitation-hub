<?php

namespace App\Modules\Invitations\Infrastructure;

use App\Modules\Catalog\Infrastructure\TemplateVersion;
use App\Modules\Leads\Infrastructure\Lead;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Invitation extends Model
{
    protected $fillable = ['public_id', 'template_version_id', 'created_by', 'lead_id', 'content', 'schema_version'];

    protected $attributes = ['status' => 'draft', 'revision' => 1, 'schema_version' => 1];

    protected function casts(): array
    {
        return ['content' => 'array', 'published_at' => 'immutable_datetime'];
    }

    public function getReferenceAttribute(): string
    {
        // The serial is global. Format the original creation month in the studio time zone.
        return strtoupper($this->created_at->copy()->setTimezone('Asia/Kolkata')->format('MY')).$this->getKey();
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function templateVersion(): BelongsTo
    {
        return $this->belongsTo(TemplateVersion::class);
    }

    public function responses(): HasMany
    {
        return $this->hasMany(RsvpResponse::class);
    }

    public function hasExpired(): bool
    {
        $expiry=app(\App\Modules\Marketing\WeddingRetention::class)->expires($this->content);
        return $expiry!==null&&!$expiry->isFuture();
    }

    public function excludedFeatures(): array
    {
        $excluded = $this->templateVersion->defaults['excluded_features'] ?? [];
        // New invitations can use the shared guest form even on older contact-only designs.
        if (($this->content['rsvp']['form'] ?? false) && filled($this->content['response_email'] ?? null)) {
            return array_diff($excluded, ['rsvp']);
        }
        return $excluded;
    }

    public function rsvpFormEnabled(): bool
    {
        return (app(\App\Modules\Invitations\Domain\SectionCatalog::class)->constrainFeatures($this->content['sections'] ?? [], ['rsvp'=>true], $this->excludedFeatures())['rsvp'] ?? false)
            && ($this->content['rsvp']['form'] ?? false)
            && app(\App\Modules\Features\FeatureFlags::class)->enabled(\App\Modules\Features\Feature::Rsvp, $this->templateVersion->template_id, $this->id);
    }

    public function publicUrl(): string
    {
        return rtrim(config('app.url'), '/').route('invitation.show', ['publicId' => $this->public_id], false);
    }
}
