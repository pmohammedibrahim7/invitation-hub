<?php

namespace App\Modules\Invitations\Application;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Catalog\Infrastructure\TemplateVersion;
use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Leads\Domain\LeadStatus;
use App\Modules\Leads\Infrastructure\Lead;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class CreateInvitation
{
    public function handle(int $operator, int $versionId, array $content, ?int $leadId = null, int $schemaVersion = 1, ?bool $musicEnabled = null, bool $reuseConversion = true): Invitation
    {
        return $this->withPublicId(function (string $publicId) use ($operator, $versionId, $content, $leadId, $schemaVersion, $musicEnabled, $reuseConversion): Invitation {
            return DB::transaction(function () use ($publicId, $operator, $versionId, $content, $leadId, $schemaVersion, $musicEnabled, $reuseConversion): Invitation {
                $lead = $leadId === null ? null : Lead::query()->lockForUpdate()->findOrFail($leadId);

                if ($reuseConversion && $lead !== null) {
                    if ($lead->converted_invitation_id !== null) {
                        return Invitation::query()->findOrFail($lead->converted_invitation_id);
                    }
                    $existing = $lead->invitations()->oldest('id')->first();
                    if ($existing !== null) {
                        return $existing;
                    }
                }

                $version = TemplateVersion::query()->find($versionId);
                if ($version === null) {
                    throw ValidationException::withMessages(['template_version_id' => 'Choose a published template version.']);
                }
                $template = Template::query()->lockForUpdate()->findOrFail($version->template_id);
                if ($template->deleted_at !== null || ! $template->active || $version->schema_version !== $schemaVersion) {
                    throw ValidationException::withMessages(['template_version_id' => 'Choose a compatible version of an enabled template.']);
                }

                $invitation = $this->insert($publicId, $operator, $versionId, $content, $schemaVersion, $lead?->id);
                if ($musicEnabled !== null) {
                    $musicId = app(\App\Modules\Features\FeatureFlags::class)->lock(\App\Modules\Features\Feature::Music);
                    if ($musicId !== null) {
                        DB::table('invitation_features')->updateOrInsert(
                            ['invitation_id' => $invitation->id, 'feature_id' => $musicId], ['enabled' => $musicEnabled],
                        );
                    }
                }
                if ($lead !== null) {
                    $lead->forceFill([
                        'status' => LeadStatus::Converted,
                        'template_id' => $lead->template_id ?? $template->id,
                        'converted_invitation_id' => $lead->converted_invitation_id ?? $invitation->id,
                        'revision' => $lead->revision + 1,
                    ])->save();
                }

                return $invitation;
            });
        });
    }

    public function duplicate(Invitation $source, int $operator): Invitation
    {
        return $this->withPublicId(fn (string $publicId) => DB::transaction(function () use ($source, $operator, $publicId): Invitation {
            $lead = $source->lead_id === null ? null : Lead::query()->lockForUpdate()->find($source->lead_id);
            $current = Invitation::query()->lockForUpdate()->findOrFail($source->id);
            if (Template::query()->lockForUpdate()->findOrFail($current->templateVersion->template_id)->deleted_at !== null) throw ValidationException::withMessages(['template_version_id'=>'This template was deleted from the collection. Choose another design for a new invitation.']);
            $content = $current->content;
            unset($content['response_email']);
            $content['rsvp']['form'] = false;
            $copy = $this->insert($publicId, $operator, $current->template_version_id, $content, $current->schema_version, $lead?->id);
            DB::table('invitation_features')->insertUsing(
                ['invitation_id', 'feature_id', 'enabled'],
                DB::table('invitation_features')->where('invitation_id', $current->id)
                    ->selectRaw('? as invitation_id, feature_id, enabled', [$copy->id]),
            );
            DB::table('invitation_media')->insertUsing(
                ['invitation_id', 'media_asset_id', 'slot', 'position'],
                DB::table('invitation_media')->where('invitation_id', $current->id)
                    ->selectRaw('? as invitation_id, media_asset_id, slot, position', [$copy->id]),
            );

            return $copy;
        }));
    }

    private function insert(string $publicId, int $operator, int $versionId, array $content, int $schemaVersion, ?int $leadId): Invitation
    {
        if (! array_key_exists('sections', $content)) {
            $presets = TemplateVersion::query()->findOrFail($versionId)->defaults['initial_sections'] ?? [];
            $presets = \App\Modules\Invitations\Domain\InvitationPlaceholders::sections($presets);
            if ($presets !== []) {
                $content['sections'] = array_map(function (array $section) use ($content): array {
                    $section['id'] = (string) \Illuminate\Support\Str::uuid();
                    if (in_array($section['type'], ['nikah', 'walima', 'reception', 'event'], true)) {
                        $section['payload'] = array_replace($section['payload'], [
                            'date' => $content['wedding_date'], 'time' => $content['wedding_time'] ?? '',
                            'venue' => $content['venue'] ?? '', 'address' => $content['address'] ?? '',
                        ]);
                    }
                    return $section;
                }, $presets);
            }
        }
        return Invitation::query()->create([
            'public_id' => $publicId,
            'lead_id' => $leadId,
            'template_version_id' => $versionId,
            'created_by' => $operator,
            'schema_version' => $schemaVersion,
            'content' => $content,
        ]);
    }

    private function withPublicId(callable $operation): Invitation
    {
        for ($attempt = 0; $attempt < 3; $attempt++) {
            $publicId = bin2hex(random_bytes(16));
            try {
                return $operation($publicId);
            } catch (UniqueConstraintViolationException $exception) {
                if (! Invitation::query()->where('public_id', $publicId)->exists() || $attempt === 2) {
                    throw $exception;
                }
            }
        }

        throw new \LogicException('Public ID retry loop ended unexpectedly.');
    }
}
