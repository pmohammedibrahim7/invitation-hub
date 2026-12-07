<?php

namespace App\Modules\Features;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Invitations\Infrastructure\Invitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

final readonly class FeatureController
{
    public function __construct(private FeatureFlags $flags) {}

    public function global(): JsonResponse
    {
        return $this->result($this->flags->resolve());
    }

    public function template(int $template): JsonResponse
    {
        Template::query()->findOrFail($template, ['id']);

        return $this->result($this->flags->resolve($template));
    }

    public function invitation(int $invitation): JsonResponse
    {
        $owner = Invitation::query()->with('templateVersion:id,template_id')->findOrFail($invitation, ['id', 'template_version_id']);

        return $this->result($this->flags->resolve($owner->templateVersion->template_id, $invitation));
    }

    public function setGlobal(Request $request, Feature $feature): Response
    {
        $data = $request->validate(['enabled' => ['required', 'boolean']]);
        $this->write($feature, (bool) $data['enabled']);

        return response()->noContent();
    }

    public function setTemplate(Request $request, int $template, Feature $feature): Response
    {
        Template::query()->findOrFail($template, ['id']);
        $this->write($feature, $this->override($request), 'template', $template);

        return response()->noContent();
    }

    public function setInvitation(Request $request, int $invitation, Feature $feature): Response
    {
        $this->write($feature, $this->override($request), 'invitation', $invitation);

        return response()->noContent();
    }

    private function override(Request $request): ?bool
    {
        $data = $request->validate(['enabled' => ['present', 'nullable', 'boolean']]);

        return $data['enabled'] === null ? null : (bool) $data['enabled'];
    }

    private function write(Feature $feature, ?bool $enabled, ?string $scope = null, ?int $id = null): void
    {
        abort_if($feature === Feature::CardInvitations && $scope !== null, 422, 'Card invitations can only be configured globally.');
        DB::transaction(function () use ($feature, $enabled, $scope, $id): void {
            if ($scope === 'invitation') {
                Invitation::query()->lockForUpdate()->findOrFail($id, ['id']);
            }
            $featureId = $this->flags->lock($feature);
            abort_if($featureId === null, 404);

            if ($scope === null) {
                DB::table('features')->where('id', $featureId)->update(['enabled' => $enabled]);

                return;
            }

            $table = DB::table($scope.'_features');
            $key = [$scope.'_id' => $id, 'feature_id' => $featureId];
            if ($enabled === null) {
                $table->where($key)->delete();
            } else {
                $table->updateOrInsert($key, ['enabled' => $enabled]);
            }
        });
    }

    private function result(array $items): JsonResponse
    {
        return response()->json(['data' => array_values($items)])->header('Cache-Control', 'private, no-store');
    }
}
