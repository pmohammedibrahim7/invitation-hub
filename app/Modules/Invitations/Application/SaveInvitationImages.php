<?php

namespace App\Modules\Invitations\Application;

use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Media\Application\ProcessMedia;
use App\Modules\Media\Infrastructure\{MediaAsset,MediaStorage};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class SaveInvitationImages
{
    public function handle(Request $request, \Closure $save): Invitation
    {
        $written=[];$storage=app(MediaStorage::class);
        try {
            return DB::transaction(function()use($request,$save,$storage,&$written){
                $invitation=$save();
                foreach($request->file('photos',[]) as $slot=>$files){
                    if(!$files)continue;
                    $position=(int)DB::table('invitation_media')->where('invitation_id',$invitation->id)->where('slot',$slot)->max('position');
                    if($slot==='social'){
                        foreach(DB::table('invitation_media')->where('invitation_id',$invitation->id)->where('slot',$slot)->pluck('media_asset_id') as $id)DB::table('privacy_media_purges')->upsert([['media_asset_id'=>$id,'created_at'=>now()]],['media_asset_id'],['media_asset_id']);
                        DB::table('invitation_media')->where('invitation_id',$invitation->id)->where('slot',$slot)->delete();
                    }
                    foreach($files as $file){
                        $asset=MediaAsset::create(['public_id'=>bin2hex(random_bytes(16)),'label'=>ucfirst($slot).' invitation image','kind'=>'image','source_mime'=>$file->getMimeType()]);
                        $written[]=$asset;$storage->putFile($asset->prefix().'/source',$file->getPathname());
                        DB::table('invitation_media')->insert(['invitation_id'=>$invitation->id,'media_asset_id'=>$asset->id,'slot'=>$slot,'position'=>++$position]);
                        ProcessMedia::dispatch($asset->id)->afterCommit();
                    }
                }
                return $invitation;
            });
        } catch(\Throwable $error){
            foreach($written as $asset){try{$storage->deleteAsset($asset);}catch(\Throwable $cleanup){report($cleanup);}}
            throw $error;
        }
    }
}
