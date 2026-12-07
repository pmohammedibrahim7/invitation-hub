<?php
namespace App\Modules\Cards;
final class CardDocument extends \Illuminate\Database\Eloquent\Model {
    protected $guarded=['id'];
    protected $attributes=['revision'=>1];
    protected function casts(): array {return ['revision'=>'integer','content'=>'array','retention_hold'=>'boolean','expires_at'=>'immutable_datetime'];}
}
