<?php
namespace App\Modules\Cards;
use Illuminate\Database\Eloquent\Model;
final class CardDesign extends Model {
    protected $guarded=['id'];
    protected function casts(): array {return ['active'=>'boolean'];}
    public function category(){return $this->belongsTo(\App\Modules\Catalog\Infrastructure\Category::class);}
    public function format(){return $this->belongsTo(CatalogFormat::class,'format_id');}
    public function scopeAvailable($q){return $q->whereNull('card_designs.deleted_at')->where('active',true)->whereHas('category',fn($q)=>$q->where('active',true))->whereHas('format',fn($q)=>$q->where('active',true));}
}
