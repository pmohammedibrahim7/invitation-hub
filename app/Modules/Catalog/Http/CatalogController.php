<?php

namespace App\Modules\Catalog\Http;

use App\Modules\Catalog\Application\PublishTemplateVersion;
use App\Modules\Catalog\Application\RendererRegistry;
use App\Modules\Catalog\Infrastructure\Category;
use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Catalog\Infrastructure\TemplateVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class CatalogController
{
    public function index(Request $request): \Symfony\Component\HttpFoundation\Response
    {
        $filters = $request->validate([
            'page' => ['sometimes','integer','min:1','max:100000000'],
            'per_page' => ['sometimes','integer',Rule::in([10,25,50,100])],
            'category_id' => ['nullable','integer',Rule::exists('categories','id')],
            'search' => ['nullable','string','max:160'],
            'status' => ['nullable',Rule::in(['enabled','disabled'])],
            'sort' => ['sometimes',Rule::in(['name','category','price_text','active','featured_order','updated_at'])],
            'direction' => ['sometimes',Rule::in(['asc','desc'])],
            'export' => ['sometimes','boolean'],
        ]);
        $sort=$filters['sort']??'name';$direction=$filters['direction']??'asc';
        $query=Template::query()->whereNull('templates.deleted_at')->with(['category:id,name,slug','latestVersion','artwork'])
            ->select('templates.*')->leftJoin('categories','categories.id','=','templates.category_id')
            ->when($filters['category_id']??null,fn($q,$id)=>$q->where('templates.category_id',$id))
            ->when($filters['search']??null,fn($q,$term)=>$q->where(fn($q)=>$q->where('templates.name','like','%'.$term.'%')->orWhere('templates.slug','like','%'.$term.'%')->orWhere('categories.name','like','%'.$term.'%')))
            ->when($filters['status']??null,fn($q,$status)=>$q->where('templates.active',$status==='enabled'))
            ->orderBy($sort==='category'?'categories.name':'templates.'.$sort,$direction)->orderBy('templates.id');
        if($filters['export']??false){
            return response()->streamDownload(function()use($query):void{
                $output=fopen('php://output','w');fputcsv($output,['Template','Slug','Category','List price','Final price','Version','Status','Featured order'],',','"','');
                foreach($query->lazy(100) as $item){
                    $row=[$item->name,$item->slug,$item->category->name,$item->list_price_display??'',$item->price_text??'',$item->latestVersion?->version??'',$item->active?'Enabled':'Disabled',$item->featured_order??''];
                    fputcsv($output,array_map(fn($v)=>preg_match('/\A[\s]*[=+@-]/u',(string)$v)?"'".$v:$v,$row),',','"','');
                }fclose($output);
            },'invitation-templates.csv',['Content-Type'=>'text/csv; charset=UTF-8','Cache-Control'=>'private, no-store']);
        }
        $templates=$query->paginate($filters['per_page']??25);
        return $this->json(['data'=>$templates->getCollection()->map(fn($t)=>$this->record($t)),
            'meta'=>['page'=>$templates->currentPage(),'last_page'=>$templates->lastPage(),'total'=>$templates->total(),'per_page'=>$templates->perPage(),'from'=>$templates->firstItem(),'to'=>$templates->lastItem()]]);
    }

    private function record(Template $template): array
    {
        $asset=$template->artwork->first(fn($asset)=>$asset->pivot->slot==='thumbnail')??$template->artwork->first(fn($asset)=>$asset->pivot->slot==='preview');
        return $template->toArray()+['thumbnail_url'=>$asset?route('admin.media.show',['asset'=>$asset->public_id,'variant'=>'thumb'],false):$template->artworkUrl('thumbnail','thumb')];
    }

    public function show(int $template): JsonResponse
    {
        return $this->json(['data'=>$this->record(Template::query()->whereNull('templates.deleted_at')->with(['category:id,name,slug','latestVersion','artwork'])->findOrFail($template))]);
    }

    public function preview(Request $request, int $template): \Symfony\Component\HttpFoundation\Response
    {
        $request->validate(['version'=>['sometimes','integer','min:1']]);
        $record=Template::query()->whereNull('templates.deleted_at')->with(['category','latestVersion','artwork'])->findOrFail($template);
        $version=$request->filled('version')?$record->versions()->where('id',$request->integer('version'))->firstOrFail():$record->latestVersion;
        abort_unless($version,404);
        $render=app(\App\Modules\Catalog\Application\TemplateDemo::class)->render($version,false);
        $spa=\App\Modules\Marketing\PublicPage::make('demo',['template'=>$record,'preview'=>['rendererKey'=>$version->renderer_key,'data'=>$render]],['title'=>$record->name.' · Admin preview','description'=>'Private template preview.','canonical'=>$request->url(),'noindex'=>true]);
        return response()->view('marketing.demo',['template'=>$record,'renderer'=>$version->renderer_key,'render'=>$render,'sections'=>$render['sections'],'content'=>['timezone'=>$render['timezone']],'countdown'=>$render['countdownAt'],'spa'=>$spa,'whatsappUrl'=>null])
            ->header('X-Robots-Tag','noindex')->header('Cache-Control','private, no-store')->header('Content-Security-Policy',"frame-ancestors 'self'");
    }

    public function counts(): JsonResponse
    {
        return $this->json(['data' => ['total' => Template::query()->whereNull('templates.deleted_at')->count()]]);
    }

    public function choices(): JsonResponse
    {
        return $this->json(['data' => Template::query()->whereNull('templates.deleted_at')->where('active', true)->orderBy('name')->orderBy('id')->get(['id', 'name'])]);
    }

    public function categories(): JsonResponse
    {
        return $this->json(['data' => Category::query()->withCount(['templates'=>fn($q)=>$q->whereNull('templates.deleted_at')])->orderBy('name')->orderBy('id')->get(['id', 'name', 'slug','active','parent_id'])]);
    }

    public function templateCategories(): JsonResponse
    {
        return $this->json(['data' => Category::query()->orderBy('name')->orderBy('id')->get(['id', 'name', 'slug'])]);
    }

    public function createCategory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['required', 'string', 'max:120', 'regex:/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/', Rule::unique('categories')],
            'active'=>['sometimes','boolean'],
            'parent_id'=>['sometimes','nullable','integer',Rule::exists('categories','id')->whereNull('parent_id')],
        ]);
        $category = \Illuminate\Support\Facades\DB::transaction(function () use ($data) {
            if (!empty($data['parent_id']) && !Category::whereKey($data['parent_id'])->whereNull('parent_id')->lockForUpdate()->first()) {
                throw \Illuminate\Validation\ValidationException::withMessages(['parent_id'=>'Choose a top-level category.']);
            }
            return Category::create($data);
        });
        return $this->json(['data' => $category], 201);
    }

    public function updateCategory(Request $request, int $category): JsonResponse
    {
        $record = Category::query()->findOrFail($category);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['prohibited'],
            'active'=>['sometimes','boolean'],
            'parent_id'=>['sometimes','nullable','integer',Rule::exists('categories','id')->whereNull('parent_id')],
        ]);
        \Illuminate\Support\Facades\DB::transaction(function () use ($record, $data) {
            $parentId = $data['parent_id'] ?? null;
            $locked = Category::whereIn('id', array_filter([$record->id,$parentId]))->orderBy('id')->lockForUpdate()->get()->keyBy('id');
            if ($parentId && ($parentId == $record->id || $locked->get($parentId)?->parent_id !== null || $record->children()->exists())) {
                throw \Illuminate\Validation\ValidationException::withMessages(['parent_id'=>'Choose a top-level category. A category with children must stay at the top level.']);
            }
            $record->update($data);
        });

        return $this->json(['data' => $record]);
    }

    public function createTemplate(Request $request): JsonResponse
    {
        $fields = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')],
            'slug' => ['required', 'string', 'max:120', 'regex:/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/', Rule::unique('templates')],
            'featured_order' => ['nullable', 'integer', 'min:0', 'max:2147483647'],
            'showcase_url' => ['nullable', 'string', 'max:2048', 'url:https', new \App\Rules\PublicHttpsUrl],
            'price_text' => ['nullable', 'string', 'max:80', function (string $attribute, mixed $value, \Closure $fail): void {
                if (filled($value) && (($amount = \App\Modules\Catalog\Price::amount((string) $value)) === null || $amount < 599)) {
                    $fail('The final template price must be at least ₹599.');
                }
            }],
            'list_price' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:99999999'],
        ]);
        $this->validateListPrice(new Template($fields));
        $template = Template::create($fields);

        return $this->json(['data' => $this->record($template->load(['category','latestVersion','artwork']))], 201);
    }

    public function updateTemplate(Request $request, int $template): JsonResponse
    {
        $record = Template::query()->whereNull('templates.deleted_at')->findOrFail($template);
        $fields = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')],
            'slug' => ['prohibited'],
            'featured_order' => ['nullable', 'integer', 'min:0', 'max:2147483647'],
            'showcase_url' => ['nullable', 'string', 'max:2048', 'url:https', new \App\Rules\PublicHttpsUrl],
            'price_text' => ['nullable', 'string', 'max:80', function (string $attribute, mixed $value, \Closure $fail): void {
                if (filled($value) && (($amount = \App\Modules\Catalog\Price::amount((string) $value)) === null || $amount < 599)) {
                    $fail('The final template price must be at least ₹599.');
                }
            }],
            'list_price' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:99999999'],
            'active' => ['required', 'boolean'],
        ]);

        abort_if($fields['active'] && ! $record->versions()->exists(), 409, 'Publish a version before enabling this template.');
        $record->fill($fields);
        $this->validateListPrice($record);
        $record->save();

        return $this->json(['data' => $this->record($record->load(['category','latestVersion','artwork']))]);
    }

    private function validateListPrice(Template $template): void
    {
        if ($template->list_price !== null && $template->list_price_display === null) {
            throw ValidationException::withMessages([
                'list_price' => 'Enter a list price higher than the final price. Use one amount for the final price.',
            ]);
        }
    }

    public function status(Request $request,int $template): JsonResponse
    {
        $data=$request->validate(['active'=>['required','boolean']]);
        return \Illuminate\Support\Facades\DB::transaction(function()use($data,$template){
            $record=Template::whereNull('deleted_at')->lockForUpdate()->findOrFail($template);
            abort_if($data['active']&&!$record->versions()->exists(),409,'Publish a version before enabling this template.');
            $record->update($data);return $this->json(['data'=>$this->record($record->load(['category','latestVersion','artwork']))]);
        });
    }

    public function destroyTemplate(int $template): \Symfony\Component\HttpFoundation\Response
    {
        return \Illuminate\Support\Facades\DB::transaction(function()use($template){
            $record=Template::whereNull('deleted_at')->lockForUpdate()->findOrFail($template);
            $record->forceFill(['active'=>false,'deleted_at'=>now()])->save();
            return response()->noContent();
        });
    }

    public function versions(int $template): JsonResponse
    {
        return $this->json([
            'data' => Template::query()->whereNull('templates.deleted_at')->findOrFail($template)->versions()->orderByDesc('version')->get()
                ->map(fn (TemplateVersion $version) => $version->toArray() + [
                    'preview_data' => app(\App\Modules\Catalog\Application\TemplateDemo::class)->render($version),
                ]),
        ]);
    }

    public function renderers(RendererRegistry $registry): JsonResponse
    {
        $entries = $registry->entries();
        $published = TemplateVersion::query()->whereIn('renderer_key', array_keys($entries))->pluck('renderer_key')->flip();
        $renderers = [];
        foreach ($entries as $key => $entry) {
            if (! $published->has($key)) {
                $renderers[] = ['key' => $key, 'name' => $entry['name']];
            }
        }

        return $this->json(['data' => $renderers]);
    }

    public function publish(Request $request, int $template, PublishTemplateVersion $publish): JsonResponse
    {
        $data = $request->validate(['renderer_key' => ['required', 'string', 'max:120']]);

        return $this->json(['data' => $publish->handle($template, $data['renderer_key'])], 201);
    }

    private function json(array $payload, int $status = 200): JsonResponse
    {
        return response()->json($payload, $status)->header('Cache-Control', 'private, no-store');
    }
}
