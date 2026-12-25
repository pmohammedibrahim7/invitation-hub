<?php

namespace App\Modules\Marketing;

use App\Modules\Catalog\Infrastructure\Category;
use App\Modules\Catalog\Infrastructure\Template;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class MarketingController
{
    private const HIGH_MOTION_DESIGNS = [
        'palace-muslim', 'moonlit-pavilion', 'palace-hindu', 'lantern-courtyard', 'magnolia-conservatory',
        'moonlit-courtyard', 'sunrise-courtyard',
    ];

    private const PAGES = [
        'cards'=>'Invitation cards', 'home' => 'Home', 'templates' => 'Templates', 'categories' => 'Categories',
        'directory' => 'Sitemap', 'contact' => 'Contact', 'about' => 'About', 'privacy' => 'Privacy policy', 'terms' => 'Terms and conditions',
    ];

    public function home(): Response
    {
        $featured = $this->orderedWebsiteTemplates(featured: true)->limit(6)->get();

        return $this->page('home', 'Animated wedding invitations', 'Choose a digital wedding invitation, make it yours, and share it with your guests.', [], [
            'testimonials'=>Testimonial::query()->where('published',true)->orderBy('display_order')->orderByDesc('id')->limit(12)->get(['id','name','subtitle','quote','stars']),
            'occasionChildren' => $this->categoryQuery()->whereNotNull('parent_id')->get(),
            'heroTemplate' => $this->cards()->where('slug', 'palace-muslim')->first(),
            'featured' => $featured, 'categories' => $this->categoryQuery()->whereNull('parent_id')->limit(10)->get(),
            'image' => '/images/wedding-hero-share.jpg',
        ])->header('Cache-Control', 'private, no-store');
    }

    public function cardCollection(Request $r): Response {
        if (!\App\Modules\Cards\CardAvailability::enabled()) {
            return redirect()->route('site.templates')->header('Cache-Control', 'private, no-store');
        }
        $filters=$r->validate(['religion'=>['nullable','string','max:120'],'format'=>['nullable','string','max:80']]);
        $designs=\App\Modules\Cards\CardDesign::available()->with(['category','format'])->when($filters['religion']??null,fn($q,$v)=>$q->whereHas('category',fn($q)=>$q->where('slug',$v)))->when($filters['format']??null,fn($q,$v)=>$q->whereHas('format',fn($q)=>$q->where('key',$v)))->orderBy('name')->limit(100)->get();
        return $this->page('cards','Invitation cards','Explore beautifully crafted wedding invitation cards. Request a personalised PNG, JPG, PDF or animated GIF.',[],['cardReligions'=>\App\Modules\Cards\CardDesign::available()->with('category')->get()->map(fn($d)=>['slug'=>$d->category->slug,'name'=>$d->category->name])->unique('slug')->values()->all(),'cardDesigns'=>$designs->map(fn($d)=>\App\Modules\Cards\CardCatalog::payload($d))->all(),'cardFormats'=>\App\Modules\Cards\CatalogFormat::where('active',true)->where('kind','card')->get(['key','name'])->all()]);
    }
    public function card(string $slug): Response {
        if (!\App\Modules\Cards\CardAvailability::enabled()) {
            return redirect()->route('site.templates')->header('Cache-Control', 'private, no-store');
        }
        $design=\App\Modules\Cards\CardDesign::available()->with(['category','format'])->where('slug',$slug)->firstOrFail();
        return $this->page('card',$design->name,'A personalised wedding invitation card, prepared by our studio.', ['slug'=>$slug],['cardDesign'=>\App\Modules\Cards\CardCatalog::payload($design)]);
    }

    public function templates(Request $request): Response
    {
        return $this->collection($request);
    }

    public function categories(): Response
    {
        return $this->page('categories', 'Invitation categories', 'Browse digital wedding invitations by ceremony or style.', [], [
            'occasionChildren' => $this->categoryQuery()->whereNotNull('parent_id')->get(),
            'categories' => $this->categoryQuery()->whereNull('parent_id')->get(),
        ]);
    }

    public function category(Request $request, string $slug): Response
    {
        return $this->collection($request, $this->categoryQuery()->where('slug', $slug)->firstOrFail());
    }

    public function template(string $slug): Response
    {
        $template = $this->cards()->with('latestVersion')->where('slug', $slug)->firstOrFail();
        $version = $template->latestVersion;

        return $this->page('template', $template->name, 'Explore the '.$template->name.' digital wedding invitation and send an inquiry to make it yours.', [
            'slug' => $slug,
        ], [
            'template' => $template,
            'image' => $template->shareArtwork(),
            'breadcrumbs' => [
                ['name' => 'Home', 'url' => $this->url('home')],
                ['name' => 'Templates', 'url' => $this->url('templates')],
                ['name' => $template->name, 'url' => $this->url('template', ['slug' => $slug])],
            ],
            'preview' => ['rendererKey' => $version->renderer_key, 'data' => app(\App\Modules\Catalog\Application\TemplateDemo::class)->render($version)],
        ]);
    }

    public function demo(string $slug): Response
    {
        $template = $this->cards()->with('latestVersion')->where('slug', $slug)->firstOrFail();
        $version = $template->latestVersion;
        $render = app(\App\Modules\Catalog\Application\TemplateDemo::class)->render($version, false);

        $data = [
            'template' => $template, 'renderer' => $version->renderer_key, 'render' => $render,
            'sections' => $render['sections'], 'content' => ['timezone' => $render['timezone']],
            'countdown' => $render['countdownAt'],
            'whatsappUrl' => WebsiteSettings::orderUrl($template, WebsiteSettings::whatsappUrl()),
        ];
        $data['spa']=PublicPage::make('demo', ['template'=>$template,'preview'=>['rendererKey'=>$version->renderer_key,'data'=>$render]], [
            'title'=>$template->name.' · Sample invitation',
            'description'=>'Preview this '.$version->occasion().' invitation design.',
            'canonical'=>$this->url('demo', ['slug'=>$slug]),
            'noindex'=>true,
            'image'=>rtrim(config('app.url'), '/').($template->shareArtwork() ?? '/images/wedding-hero-share.jpg'),
        ]);
        if (request()->header('X-Public-Spa') === '1') { return response()->json($data['spa'])->header('X-Robots-Tag','noindex')->header('Cache-Control','private, no-store')->header('Vary','X-Public-Spa'); }
        return response()->view('marketing.demo',$data)->header('X-Robots-Tag','noindex')->header('Cache-Control','private, no-store')->header('Vary','X-Public-Spa');
    }

    public function contact(Request $request): Response
    {
        if ($request->filled('card') && !\App\Modules\Cards\CardAvailability::enabled()) {
            return redirect()->route('site.templates')->header('Cache-Control', 'private, no-store');
        }
        $slug = $request->query('template');
        $oldTemplate = $request->old('template_id');
        $selected = null;
        if (is_string($slug) && strlen($slug) <= 120) {
            $selected = Template::query()->availableForCatalog()->where('slug', $slug)->first();
        } elseif ((is_int($oldTemplate) || is_string($oldTemplate))
            && preg_match('/\A[1-9][0-9]{0,17}\z/', (string) $oldTemplate)) {
            $selected = Template::query()->availableForCatalog()->find($oldTemplate);
        }

        return $this->page('contact', 'Contact', 'Tell us about your wedding and the invitation you would like to create.', [], [
            'selectedCard'=>is_string($request->query('card'))?\App\Modules\Cards\CardDesign::available()->where('slug',$request->query('card'))->first(['id','name']):null,
            'selected' => $selected,
        ])->header('Cache-Control', 'private, no-store');
    }

    public function info(Request $request): Response
    {
        $page = substr($request->route()->getName(), strlen('site.'));
        $description = match ($page) {
            'about' => 'How Invitation Hub helps couples bring wedding details together in a shareable digital invitation.',
            'privacy' => 'How information is used when you send an inquiry, share an invitation, or submit an RSVP.',
            'terms' => 'Terms for using Invitation Hub, browsing templates, and sharing digital invitations.',
        };

        return $this->page($page, self::PAGES[$page], $description);
    }

    public function sitemapPage(): Response
    {
        $links=[['title'=>'Explore the studio','links'=>collect(self::PAGES)->reject(fn($name,$key)=>$key==='directory'||($key==='cards'&&!\App\Modules\Cards\CardAvailability::enabled()))->map(fn($name,$key)=>['name'=>$name,'url'=>$this->url($key)])->values()->all()],
            ['title'=>'Invitation categories','links'=>$this->categoryQuery()->get()->map(fn($c)=>['name'=>$c->name,'url'=>$this->url('category',['slug'=>$c->slug])])->all()]];
        return $this->page('directory','Sitemap','Explore our wedding collections and studio pages.',[],['sitemapLinks'=>$links]);
    }

    public function robots(): Response
    {
        return response("User-agent: *\nDisallow: /admin/\nDisallow: /admin$\nDisallow: /api/\nSitemap: ".$this->url('sitemap')."\n")
            ->header('Content-Type', 'text/plain; charset=UTF-8');
    }

    public function sitemap(): Response
    {
        $seo=SeoSettings::settings();
        return response()->stream(function () use ($seo): void {
            echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n", '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
            foreach (array_keys(self::PAGES) as $page) {
                if($page==='cards'&&!\App\Modules\Cards\CardAvailability::enabled())continue;
                if(!SeoSettings::indexable(parse_url($this->url($page),PHP_URL_PATH)?:'/',$seo))continue;
                echo '<url><loc>', e($this->url($page)), '</loc></url>';
            }
            foreach ($this->categoryQuery()->reorder()->select('id', 'slug')->lazyById() as $category) {
                if(!SeoSettings::indexable('/categories/'.$category->slug,$seo))continue;
                echo '<url><loc>', e($this->url('category', ['slug' => $category->slug])), '</loc></url>';
            }
            echo '</urlset>';
        }, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    private function collection(Request $request, ?Category $category = null): Response
    {
        $page = filter_var($request->query('page', '1'), FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 100000000]]);
        abort_if($page === false, 404);
        $templates = $this->orderedWebsiteTemplates()->when($category, fn ($query) => $query->inWebsiteCategory($category->id))
            ->paginate(24, ['*'], 'page', $page);
        abort_if($page > $templates->lastPage(), 404);
        $route = $category ? 'category' : 'templates';
        $params = $category ? ['slug' => $category->slug] : [];
        if ($page > 1) {
            $params['page'] = $page;
        }

        return $this->page($route, $category?->name ?? 'Invitation website templates',
            $category ? 'Browse designs in '.$category->name.'.' : 'Browse animated wedding invitation templates and preview the designs.',
            $params, ['templates' => $templates, 'category' => $category, 'categories' => $this->categoryQuery()->where('parent_id', $category?->parent_id ?? $category?->id)->get()]);
    }

    private function orderedWebsiteTemplates(bool $featured = false): Builder
    {
        $places = implode(',', array_fill(0, count(self::HIGH_MOTION_DESIGNS), '?'));
        $query = $this->cards()->orderByRaw(
            "CASE WHEN templates.slug IN ($places) THEN 0 ELSE 1 END",
            self::HIGH_MOTION_DESIGNS
        );
        if ($featured) {
            $query->orderByRaw('CASE WHEN featured_order IS NULL THEN 1 ELSE 0 END')
                ->orderBy('featured_order');
        }

        // A daily permutation keeps independently requested pages in the same order.
        $day = now('Asia/Kolkata')->toDateString();
        $stride = 10001 + hexdec(substr(hash('sha256', $day), 0, 6)) % 80000;
        return $query->orderByRaw('((templates.id % 104729) * ?) % 104729', [$stride])
            ->orderBy('templates.id');
    }

    private function cards(): Builder
    {
        return Template::query()->availableForCatalog()->with(['category:id,name,slug', 'artwork:id,public_id,variants', 'latestVersion']);
    }

    private function categoryQuery(): Builder
    {
        $count = Template::query()->availableForCatalog()->selectRaw('count(*)')
            ->where(fn ($q) => $q->whereColumn('templates.category_id','categories.id')
                ->orWhereIn('templates.category_id', fn ($child) => $child->select('child.id')->from('categories as child')
                    ->whereColumn('child.parent_id','categories.id')));
        $cover = (clone $count)->select('templates.id')
            ->orderByRaw('CASE WHEN featured_order IS NULL THEN 1 ELSE 0 END')
            ->orderBy('featured_order')->orderBy('templates.id')->limit(1);
        return Category::query()->where('active',true)->select('categories.*')
            ->selectSub($count,'templates_count')->selectSub($cover,'cover_template_id')
            ->where(fn ($q) => $q->whereHas('templates', fn ($t) => $t->availableForCatalog())
                ->orWhereHas('children.templates', fn ($t) => $t->availableForCatalog()))
            ->orderByDesc('templates_count')->orderBy('name')->orderBy('id');
    }

    private function page(string $page, string $title, string $description, array $params = [], array $data = []): Response
    {
        $canonical = $this->url($page, $params);
        $brand = WebsiteSettings::profile()['business_name'];
        $sourceImage=$data['image']??'/images/wedding-hero-share.jpg';
        $image=preg_match('/\Ahttps?:\/\//',$sourceImage)?$sourceImage:rtrim(config('app.url'),'/').$sourceImage;
        $seo=SeoSettings::meta(parse_url($canonical,PHP_URL_PATH)?:'/',$title,$description,$image,$brand,isset($data['image']));
        $title=$seo['title'];$description=$seo['description'];$image=$seo['image'];
        $schema = ['@context' => 'https://schema.org', '@type' => $page === 'home' ? 'WebSite' : (in_array($page,['templates','category','categories','directory'])?'CollectionPage':'WebPage'),
            'name' => $page === 'home' ? $brand : $title, 'url' => $canonical, 'description' => $description];
        if (isset($data['breadcrumbs'])) {
            $schema['breadcrumb'] = [
                '@type' => 'BreadcrumbList',
                'itemListElement' => array_map(fn ($crumb, $index) => [
                    '@type' => 'ListItem', 'position' => $index + 1, 'name' => $crumb['name'], 'item' => $crumb['url'],
                ], $data['breadcrumbs'], array_keys($data['breadcrumbs'])),
            ];
        }

        if(!isset($schema['breadcrumb'])&&$page!=='home')$schema['breadcrumb']=['@type'=>'BreadcrumbList','itemListElement'=>[['@type'=>'ListItem','position'=>1,'name'=>'Home','item'=>$this->url('home')],['@type'=>'ListItem','position'=>2,'name'=>$title,'item'=>$canonical]]];
        $schema['publisher']=['@type'=>'Organization','@id'=>$this->url('home').'#organization','name'=>$brand,'url'=>$this->url('home')];
        $business=WebsiteSettings::profile();
        $schema['publisher'] += array_filter(['email'=>$business['business_email'],'telephone'=>$business['business_phone'],'address'=>$business['business_place']]);
        if(isset($data['templates']))$schema['mainEntity']=['@type'=>'ItemList','itemListElement'=>$data['templates']->getCollection()->values()->map(fn($t,$i)=>['@type'=>'ListItem','position'=>(($data['templates']->currentPage()-1)*$data['templates']->perPage())+$i+1,'name'=>$t->name,'url'=>$this->url('template',['slug'=>$t->slug])])->all()];
        if(isset($data['template']))$schema['mainEntity']=['@type'=>'CreativeWork','name'=>$data['template']->name,'description'=>$description,'url'=>$canonical,'image'=>$image];


        $data['availableOccasions'] = $this->categoryQuery()->whereNull('parent_id')->get()
            ->map(fn (Category $category) => ['slug' => $category->slug, 'name' => $category->name])->all();
        $spa=PublicPage::make($page,$data,['title'=>$seo['document_title'],'description'=>$description,'canonical'=>$canonical,'noindex'=>$seo['noindex'],'schema'=>$schema,'image'=>$image,'keywords'=>$seo['keywords'],'locale'=>$seo['locale'],'googleVerification'=>$seo['google_verification'],'bingVerification'=>$seo['bing_verification']]);
        if (request()->header('X-Public-Spa') === '1') { return response()->json($spa)->header('Cache-Control','private, no-store')->header('Vary','X-Public-Spa'); }
        return response()->view('marketing.'.match ($page) {
            'card'=>'cards', 'category' => 'templates', 'about', 'privacy', 'terms' => 'info', default => $page,
        }, $data + [
            'page' => $page, 'title' => $title, 'description' => $description, 'brand' => $brand,
            'seo'=>$seo, 'canonical' => $canonical, 'schema' => $schema, 'shareImage' => $image, 'channels' => $this->channels(), 'spa'=>$spa,
        ])->header('Cache-Control','private, no-store')->header('Vary','X-Public-Spa');
    }

    private function url(string $page, array $params = []): string
    {
        return rtrim(config('app.url'), '/').route('site.'.$page, $params, false);
    }

    private function channels(): array
    {
        $handle = ltrim((string) config('marketing.instagram'), '@');
        $email = (string) WebsiteSettings::profile()['business_email'];

        return array_filter([
            'WhatsApp' => WebsiteSettings::whatsappUrl(),
            'Instagram' => WebsiteSettings::instagramUrl() ?? (preg_match('/\A[a-zA-Z0-9._]{1,30}\z/', $handle) ? 'https://www.instagram.com/'.$handle.'/' : null),
            'Email' => filter_var($email, FILTER_VALIDATE_EMAIL) ? 'mailto:'.$email : null,
        ]);
    }
}

