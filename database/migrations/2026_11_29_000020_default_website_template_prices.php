<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
return new class extends Migration {
    public function up():void { DB::table('templates')->where(fn($q)=>$q->whereNull('price_text')->orWhereRaw('TRIM(price_text) = ?', ['']))->update(['price_text'=>'349']); }
    public function down():void { /* Keep administrator prices intact. */ }
};
