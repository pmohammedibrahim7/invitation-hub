<?php

namespace App\Modules\Identity;

use App\Modules\Identity\Infrastructure\Permission;
use App\Modules\Identity\Infrastructure\Role;

final class PermissionCatalog
{
    public static function definitions(): array
    {
        $groups=[
            'cards'=>['view','create','update','export','manage','delete'], 'admin'=>['access'], 'dashboard'=>['view'], 'analytics'=>['view','export'],
            'templates'=>['view','create','update','publish','delete'], 'categories'=>['view','manage'],
            'invitations'=>['view','create','update','publish','duplicate','delete'], 'rsvp'=>['view'],
            'leads'=>['view','create','update','delete','convert'], 'media'=>['view','upload','manage','delete'],
            'features'=>['view','manage'], 'testimonials'=>['view','manage'], 'business'=>['view','manage'],
            'seo'=>['view','manage'], 'privacy'=>['view','manage'], 'maintenance'=>['view','manage'],
            'access'=>['view','manage'], 'audit'=>['view'], 'settings'=>['manage'],
        ];
        $result=[];
        foreach($groups as $group=>$actions)foreach($actions as $action)$result[$group.'.'.$action]=ucfirst($group).' · '.ucfirst($action);
        return $result;
    }

    public static function install(): void
    {
        foreach(self::definitions() as $key=>$name)Permission::firstOrCreate(['key'=>$key],['name'=>$name]);
        if($owner=Role::where('key','operator')->first())$owner->permissions()->syncWithoutDetaching(Permission::whereIn('key',array_keys(self::definitions()))->pluck('id'));
        $presets=[
            'analyst'=>['Analyst',['admin.access','dashboard.view','analytics.view','analytics.export']],
            'catalog-editor'=>['Catalog editor',['admin.access','dashboard.view','templates.view','templates.create','templates.update','templates.publish','categories.view','categories.manage','media.view','media.upload','media.manage']],
            'invitation-editor'=>['Invitation editor',['admin.access','dashboard.view','invitations.view','invitations.create','invitations.update','invitations.duplicate','rsvp.view','media.view','media.upload','media.manage','leads.view']],
            'support'=>['Support',['admin.access','dashboard.view','leads.view','leads.create','leads.update','invitations.view','rsvp.view']],
        ];
        foreach($presets as $key=>[$name,$keys]){
            $role=Role::firstOrCreate(['key'=>$key],['name'=>$name]);
            if($role->wasRecentlyCreated)$role->permissions()->sync(Permission::whereIn('key',$keys)->pluck('id'));
        }
    }
}
