<?php
namespace App\Modules\Cards;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
final class CardRequest extends FormRequest {
    public function rules(): array {
        $hex=['required','regex:/\A#[0-9a-fA-F]{6}\z/'];
        return [
            'name'=>['required','string','max:160'],'design_id'=>['required','integer',Rule::exists('card_designs','id')], 'revision'=>[$this->isMethod('POST')?'sometimes':'required','integer','min:1','max:2147483646'],
            'final_event_date'=>['required','date_format:Y-m-d','after_or_equal:'.(!$this->isMethod('POST')&&$this->input('final_event_date')===CardDocument::find($this->route('card'))?->final_event_date?'1900-01-01':now(in_array($this->input('timezone'),timezone_identifiers_list())?$this->input('timezone'):'Asia/Kolkata')->toDateString()),'before_or_equal:9998-12-31'],'timezone'=>['required','timezone:all','max:64'],
            'retention_hold'=>['required','boolean'],'retention_hold_reason'=>['nullable','required_if:retention_hold,true','string','max:1600'],
            'content'=>['required','array:width_mm,height_mm,margins,border,background,ink,accent,decoration,animation,layout,artwork,artwork_opacity,blocks'],
            'content.artwork'=>['sometimes','nullable',Rule::in(array_keys(json_decode(file_get_contents(resource_path('js/cards/artwork.json')),true)))],
            'content.artwork_opacity'=>['sometimes','numeric','between:0,1'],
            'content.layout'=>['sometimes',Rule::in(['classic','editorial','split','garden','polaroid','royal','festive','minimal'])],
            'content.width_mm'=>['required','numeric','between:90,300'],'content.height_mm'=>['required','numeric','between:90,420'],
            'content.margins'=>['required','array:top,right,bottom,left'],'content.margins.top'=>['required','numeric','between:8,100'],'content.margins.right'=>['required','numeric','between:8,100'],'content.margins.bottom'=>['required','numeric','between:8,100'],'content.margins.left'=>['required','numeric','between:8,100'],'content.margins.*'=>['required','numeric','between:8,100'],
            'content.border'=>['required','array:style,inset,width,color'],'content.border.style'=>['required',Rule::in(['none','single','double','ornate','dashed'])],'content.border.inset'=>['required','numeric','between:2,18'],'content.border.width'=>['required','numeric','between:0.2,3'],'content.border.color'=>$hex,
            'content.background'=>$hex,'content.ink'=>$hex,'content.accent'=>$hex,'content.decoration'=>['required',Rule::in(['wildflower','olive-press','lotus-print','heritage','chintz','silk-ribbon','minimal','arabesque','botanical','marigold','lace','paisley','geometry','rose','arch'])],'content.animation'=>['required',Rule::in(['none','petals','sparkle','leaves'])],
            'content.blocks'=>['required','array','list','min:1','max:80'],'content.blocks.*'=>['required','array:id,text,size,font,color,align,direction,bold,italic,gap,visible,columns,right_text,image_id,image_height,right_image_id,image_layout,image_shape,image_fit,image_x,image_y,right_image_x,right_image_y,photo_role,page_break_before,keep_together'],
            'content.blocks.*.page_break_before'=>['sometimes','boolean'],'content.blocks.*.keep_together'=>['sometimes','boolean'],
            'content.blocks.*.image_layout'=>['sometimes',Rule::in(['single','pair'])],'content.blocks.*.photo_role'=>['sometimes',Rule::in(['bride','groom','couple'])],
            'content.blocks.*.image_shape'=>['sometimes',Rule::in(['rectangle','rounded','circle','oval','arch','polaroid'])],'content.blocks.*.image_fit'=>['sometimes',Rule::in(['cover','contain'])],'content.blocks.*.right_image_x'=>['sometimes','numeric','between:0,100'],'content.blocks.*.right_image_y'=>['sometimes','numeric','between:0,100'],'content.blocks.*.image_x'=>['sometimes','numeric','between:0,100'],'content.blocks.*.image_y'=>['sometimes','numeric','between:0,100'],
            'content.blocks.*.right_image_id'=>['nullable','string','regex:/\A[a-f0-9]{32}\z/',Rule::exists('media_assets','public_id')->where('kind','image')->where('status','ready')],
            'content.blocks.*.columns'=>['required','integer',Rule::in([1,2])],'content.blocks.*.right_text'=>['present','nullable','string','max:4000'],'content.blocks.*.image_id'=>['nullable','string','regex:/\A[a-f0-9]{32}\z/',Rule::exists('media_assets','public_id')->where('kind','image')->where('status','ready')],'content.blocks.*.image_height'=>['required','numeric','between:10,240'],
            'content.blocks.*.id'=>['required','uuid','distinct'],'content.blocks.*.text'=>['present','nullable','string','max:4000'],'content.blocks.*.size'=>['required','numeric','between:8,64'],
            'content.blocks.*.font'=>['required',Rule::in(['serif','script','sans','tamil','arabic'])],'content.blocks.*.color'=>$hex,'content.blocks.*.align'=>['required',Rule::in(['left','center','right'])],'content.blocks.*.direction'=>['required',Rule::in(['ltr','rtl'])],
            'content.blocks.*.bold'=>['required','boolean'],'content.blocks.*.italic'=>['required','boolean'],'content.blocks.*.visible'=>['required','boolean'],'content.blocks.*.gap'=>['required','numeric','between:0,25'],
        ];
    }
    public function withValidator($v): void {$v->after(function($v){if($v->errors()->isNotEmpty())return;if(collect($this->input('content.blocks',[]))->contains(fn($b)=>is_array($b)&&(!empty($b['image_id'])||!empty($b['right_image_id'])))&&!$this->user()?->hasPermission('media.view'))$v->errors()->add('content.blocks','Media access is required to use uploaded images.');if(strlen(json_encode($this->input('content')))>150000)$v->errors()->add('content','Card content is too large.');$border=$this->input('content.border');$margins=$this->input('content.margins');if($border['style']!=='none'&&min($margins)<=$border['inset']+$border['width']/2+(in_array($border['style'],['double','ornate'])?2:0))$v->errors()->add('content.border','Keep the border outside all content margins.');$w=$this->input('content.width_mm');$h=$this->input('content.height_mm');$m=$this->input('content.margins',[]);if(is_numeric($w)&&is_numeric($h)&&is_array($m)&&count(array_filter($m,'is_numeric'))===4&&($m['left']+$m['right']>$w-50||$m['top']+$m['bottom']>$h-50))$v->errors()->add('content.margins','Keep at least 50 mm of usable space in each direction.');});}
}
