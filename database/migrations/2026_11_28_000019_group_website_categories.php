<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->foreignId('parent_id')->nullable()->constrained('categories')->restrictOnDelete();
        });
        $parent = DB::table('categories')->where('slug', 'wedding-invitation-websites')->value('id');
        $parent ??= DB::table('categories')->insertGetId([
            'name'=>'Wedding Invitation Websites', 'slug'=>'wedding-invitation-websites',
            'active'=>true, 'created_at'=>now(), 'updated_at'=>now(),
        ]);
        DB::table('categories')->whereIn('slug', ['muslim-wedding','christian-weddings','hindu-weddings'])
            ->update(['parent_id'=>$parent]);
    }

    public function down(): void
    {
        Schema::table('categories', fn (Blueprint $table) => $table->dropConstrainedForeignId('parent_id'));
        $parent = DB::table('categories')->where('slug', 'wedding-invitation-websites')->value('id');
        if ($parent && !DB::table('templates')->where('category_id',$parent)->exists()
            && !DB::table('card_designs')->where('category_id',$parent)->exists()) {
            DB::table('categories')->where('id',$parent)->delete();
        }
    }
};
