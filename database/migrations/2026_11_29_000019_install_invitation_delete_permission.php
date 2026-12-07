<?php

use Illuminate\Database\Migrations\Migration;

return new class extends Migration {
    public function up():void { \App\Modules\Identity\PermissionCatalog::install(); }
    public function down():void { /* Preserve existing permission assignments. */ }
};
