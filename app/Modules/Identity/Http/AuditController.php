<?php

namespace App\Modules\Identity\Http;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class AuditController
{
    public function index(Request $r)
    {
        $d=$r->validate(['page'=>['sometimes','integer','min:1','max:100000']]);
        return response()->json(DB::table('admin_audit_events')->orderByDesc('id')->paginate(50,['*'],'page',$d['page']??1))->header('Cache-Control','private, no-store');
    }
}
