<?php
namespace App\Modules\Cards;
final class CatalogFormat extends \Illuminate\Database\Eloquent\Model {
    protected $guarded=['id'];
    protected function casts(): array {return ['active'=>'boolean'];}
}
