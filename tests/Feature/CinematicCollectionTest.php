<?php

namespace Tests\Feature;

use App\Modules\Catalog\Application\RendererRegistry;
use App\Modules\Catalog\Infrastructure\Template;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class CinematicCollectionTest extends TestCase
{
    use RefreshDatabase;

    public function test_all_sixteen_cinematic_templates_install_and_serve_their_own_covers_and_content(): void
    {
        $this->withoutVite();
        $intros = ['aurelia', 'floral-door', 'wax-seal', 'celestial'];
        $collections = [
            'muslim' => ['muslim-wedding', ['Nikah', 'Walima']],
            'hindu' => ['hindu-weddings', ['Mehendi', 'Muhurtham', 'Reception']],
            'christian' => ['christian-weddings', ['Wedding ceremony', 'Wedding reception']],
            'modern' => ['modern-wedding-websites', ['Wedding ceremony', 'Dinner and celebration']],
        ];
        $keys = [];
        foreach ($intros as $intro) {
            foreach (array_keys($collections) as $collection) {
                $keys[] = $intro.'-'.$collection.'-v1';
            }
        }

        self::assertSame([], array_diff($keys, app(RendererRegistry::class)->builtRenderers()));
        $this->artisan('catalog:install-templates', ['keys' => $keys])->assertSuccessful();
        $this->artisan('catalog:install-templates', ['keys' => $keys])->assertSuccessful();
        $this->assertDatabaseCount('templates', 16);
        $this->assertDatabaseCount('template_versions', 16);

        foreach ($intros as $intro) {
            foreach ($collections as $collection => [$category, $events]) {
                $slug = $intro.'-'.$collection;
                $key = $slug.'-v1';
                $template = Template::where('slug', $slug)->sole();
                self::assertSame($category, $template->category->slug);
                self::assertSame('₹599', $template->price_display);
                self::assertFileExists(public_path('images/templates/'.$key.'.jpg'));
                $demo = $this->get('/templates/'.$slug.'/demo', ['X-Public-Spa' => '1'])
                    ->assertOk()->assertJsonPath('preview.rendererKey', $key)
                    ->assertHeader('X-Robots-Tag', 'noindex');
                $titles = collect($demo->json('preview.data.sections'))
                    ->where('type', 'event')->pluck('payload.title')->all();
                self::assertSame($events, array_values($titles));
                self::assertStringEndsWith('/images/templates/'.$key.'.jpg', $demo->json('image'));
                self::assertSame($collection === 'muslim', collect($demo->json('preview.data.sections'))->contains('type', 'bismillah'));
            }
        }
    }
}
