<?php

namespace App\Modules\Catalog\Application;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Catalog\Infrastructure\TemplateVersion;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final readonly class PublishTemplateVersion
{
    public function __construct(private RendererRegistry $registry) {}

    public function handle(int $templateId, string $rendererKey): TemplateVersion
    {
        $definition = $this->registry->entries()[$rendererKey] ?? null;
        if ($definition === null
            || ! is_file(resource_path("js/invitations/templates/{$rendererKey}.tsx"))
            || (app()->isProduction() && ! in_array($rendererKey, $this->registry->builtRenderers(), true))) {
            throw ValidationException::withMessages(['renderer_key' => 'Choose a renderer included in this deployment.']);
        }

        try {
            return DB::transaction(function () use ($templateId, $rendererKey, $definition): TemplateVersion {
                $template = Template::query()->whereNull('deleted_at')->lockForUpdate()->findOrFail($templateId);

                return $template->versions()->create([
                    'version' => $template->versions()->max('version') + 1,
                    'renderer_key' => $rendererKey,
                    'schema_version' => $definition['schema_version'],
                    'defaults' => $definition['defaults'],
                    'published_at' => now(),
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['renderer_key' => 'This renderer is already published.']);
        }
    }
}
