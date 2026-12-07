<?php

namespace App\Modules\Identity\Infrastructure;

use Illuminate\Database\Eloquent\Model;

final class Permission extends Model
{
    protected $fillable = ['key', 'name'];
}
