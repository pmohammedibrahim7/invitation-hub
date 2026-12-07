<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;

final class TestimonialController
{
    public function index(Request $request)
    {
        $data=$request->validate(['page'=>['sometimes','integer','min:1'],'search'=>['nullable','string','max:160'],'status'=>['nullable','in:published,draft,archived']]);
        $query=Testimonial::query();
        if(($data['status']??'')==='archived')$query->onlyTrashed();
        elseif(isset($data['status']))$query->where('published',$data['status']==='published');
        $items=$query->when($data['search']??null,fn($q,$term)=>$q->where(fn($q)=>$q->where('name','like','%'.$term.'%')->orWhere('quote','like','%'.$term.'%')))->orderBy('display_order')->orderByDesc('id')->paginate(25);
        return response()->json(['data'=>$items->items(),'meta'=>['page'=>$items->currentPage(),'last_page'=>$items->lastPage(),'total'=>$items->total()]])->header('Cache-Control','private, no-store');
    }
    public function show(int $testimonial) { return $this->response(Testimonial::query()->findOrFail($testimonial)); }
    public function store(Request $request) { return $this->response(Testimonial::query()->create($this->fields($request)),201); }
    public function update(Request $request,int $testimonial) { $item=Testimonial::query()->findOrFail($testimonial);$item->update($this->fields($request));return $this->response($item); }
    public function archive(int $testimonial) { Testimonial::query()->findOrFail($testimonial)->delete();return response()->noContent(); }
    public function restore(int $testimonial) { $item=Testimonial::onlyTrashed()->findOrFail($testimonial);$item->restore();return $this->response($item); }
    private function fields(Request $request): array { return $request->validate(['name'=>['required','string','max:160'],'subtitle'=>['nullable','string','max:160'],'quote'=>['required','string','max:2000'],'stars'=>['required','integer','between:1,5'],'published'=>['required','boolean'],'display_order'=>['required','integer','between:0,2147483647']]); }
    private function response(Testimonial $item,int $status=200) { return response()->json(['data'=>$item],$status)->header('Cache-Control','private, no-store'); }
}
