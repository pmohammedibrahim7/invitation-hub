<?php

namespace App\Modules\Marketing;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

final class Testimonial extends Model
{
    use SoftDeletes;
    protected $fillable=['name','subtitle','quote','stars','published','display_order'];
    protected function casts(): array { return ['stars'=>'integer','published'=>'boolean','display_order'=>'integer']; }
}
