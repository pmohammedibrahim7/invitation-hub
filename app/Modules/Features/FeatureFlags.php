<?php

namespace App\Modules\Features;

use Illuminate\Database\Query\JoinClause;
use Illuminate\Support\Facades\DB;
use LogicException;

final class FeatureFlags
{
    public function resolve(?int $templateId = null, ?int $invitationId = null, ?Feature $feature = null): array
    {
        $keys = $feature === null ? array_column(Feature::cases(), 'value') : [$feature->value];
        if($templateId!==null||$invitationId!==null)$keys=array_values(array_diff($keys,['card_invitations']));
        $query = DB::table('features')->whereIn('features.key', $keys)
            ->select('features.key', 'features.name', 'features.enabled as global_enabled');

        foreach (['template' => $templateId, 'invitation' => $invitationId] as $scope => $id) {
            if ($id === null) {
                continue;
            }
            $table = $scope.'_features';
            $query->leftJoin($table, fn (JoinClause $join) => $join
                ->on($table.'.feature_id', '=', 'features.id')->where($table.'.'.$scope.'_id', $id))
                ->addSelect($table.'.enabled as '.$scope.'_enabled');
        }

        return $query->orderBy('features.id')->get()->keyBy('key')->map(function ($row): array {
            $global = (bool) $row->global_enabled;
            $template = isset($row->template_enabled) ? (bool) $row->template_enabled : null;
            $invitation = isset($row->invitation_enabled) ? (bool) $row->invitation_enabled : null;
            $deniedBy = match (true) {
                ! $global => 'global',
                $template === false => 'template',
                $invitation === false => 'invitation',
                default => null,
            };

            return [
                'key' => $row->key, 'name' => $row->key === Feature::CardInvitations->value ? 'Cards on the public site' : $row->name, 'global' => $global,
                'template' => $template, 'invitation' => $invitation,
                'enabled' => $deniedBy === null, 'denied_by' => $deniedBy,
            ];
        })->all();
    }

    public function enabled(Feature $feature, int $templateId, int $invitationId): bool
    {
        return $this->resolve($templateId, $invitationId, $feature)[$feature->value]['enabled'] ?? false;
    }

    public function lock(Feature $feature, bool $shared = false): ?int
    {
        if (DB::transactionLevel() === 0) {
            throw new LogicException('Feature locks require an active transaction.');
        }

        $query = DB::table('features')->where('key', $feature->value);

        return ($shared ? $query->sharedLock() : $query->lockForUpdate())->first(['id'])?->id;
    }
}
