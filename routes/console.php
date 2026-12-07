<?php

use App\Modules\Catalog\Application\RendererRegistry;
use App\Modules\Catalog\Infrastructure\TemplateVersion;
use App\Modules\Marketing\BusinessLogo;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;
use App\Modules\Media\Application\ProcessMedia;
use App\Modules\Media\Infrastructure\MediaAsset;

Schedule::command('media:prune')->daily()->withoutOverlapping();

Artisan::command('branding:trim-logo', function (BusinessLogo $logo): void {
    $this->info($logo->trimCurrent() ? 'Business logo padding trimmed.' : 'The saved logo did not require an update.');
})->purpose('Trim blank padding from the uploaded business logo');

if (config('backup.enabled')) {
    Schedule::command('backup:create')->dailyAt(config('backup.time'))->timezone('UTC');
}

Artisan::command('catalog:install-templates {keys?*}', function (RendererRegistry $registry): int {
    $keys = $this->argument('keys') ?: array_keys(array_filter($registry->entries(), fn ($entry) => isset($entry['defaults']['catalog'])));
    foreach ($keys as $key) {
        try {
            $template = app(\App\Modules\Catalog\Application\InstallRegisteredTemplate::class)->handle($key);
            $this->info('Template ready: '.$template->name);
            $this->info(route('site.demo', ['slug' => $template->slug]));
        } catch (\InvalidArgumentException|\LogicException $exception) {
            $this->error($exception->getMessage());
            return 1;
        }
    }
    return 0;
})->purpose('Install built registry templates with catalog metadata, preserving existing settings');

Artisan::command('catalog:install-studio-designs', function (RendererRegistry $registry): int {
    foreach (['engagement-rings-v1', 'nikah-storybook-v1'] as $key) {
        if (! in_array($key, $registry->builtRenderers(), true)) {
            $this->error('Build the frontend before installing '.$key);
            return 1;
        }
        $entry = $registry->entries()[$key];
        $catalog = $entry['defaults']['catalog'];
        $template = \Illuminate\Support\Facades\DB::transaction(function () use ($entry, $catalog, $key) {
            $category = \App\Modules\Catalog\Infrastructure\Category::query()->firstOrCreate(
                ['slug' => $catalog['category_slug']], ['name' => $catalog['category_name']],
            );
            $template = \App\Modules\Catalog\Infrastructure\Template::query()->firstOrCreate(
                ['slug' => $catalog['slug']], ['name' => $entry['name'], 'category_id' => $category->id, 'featured_order' => $catalog['featured_order']],
            );
            $version = TemplateVersion::query()->where('renderer_key', $key)->first();
            if ($version === null) {
                app(\App\Modules\Catalog\Application\PublishTemplateVersion::class)->handle($template->id, $key);
                $template->update(['active' => true]);
            } elseif ($version->template_id !== $template->id) {
                throw new \LogicException('Renderer already belongs to another template: '.$key);
            }
            return $template;
        });
        $this->info('Template ready: '.$template->name);
        $this->info(route('site.demo', ['slug' => $template->slug]));
    }
    return 0;
})->purpose('Install the engagement and illustrated Nikah designs without overwriting existing settings');

Artisan::command('catalog:install-fouzan', function (RendererRegistry $registry): int {
    if (! in_array('fouzan-v1', $registry->builtRenderers(), true)) {
        $this->error('Build the frontend before installing this template.');
        return 1;
    }
    $template = \Illuminate\Support\Facades\DB::transaction(function () {
        $category = \App\Modules\Catalog\Infrastructure\Category::query()->firstOrCreate(
            ['slug' => 'muslim-wedding'], ['name' => 'Muslim Wedding'],
        );
        $template = \App\Modules\Catalog\Infrastructure\Template::query()->firstOrCreate(
            ['slug' => 'fouzan-blush-gold'], ['name' => 'Fouzan · Blush & Gold', 'category_id' => $category->id, 'featured_order' => 0],
        );
        $version = TemplateVersion::query()->where('renderer_key', 'fouzan-v1')->first();
        if ($version === null) {
            app(\App\Modules\Catalog\Application\PublishTemplateVersion::class)->handle($template->id, 'fouzan-v1');
            $template->update(['active' => true]);
        } elseif ($version->template_id !== $template->id) {
            throw new \LogicException('This renderer is already published to another template.');
        }
        return $template;
    });
    $this->info('Template ready: '.$template->name);
    $this->info(route('site.demo', ['slug' => $template->slug]));
    return 0;
})->purpose('Install the versioned Fouzan design without overwriting existing template settings');

Artisan::command('media:recover-pending', function (): void {
    $pending = MediaAsset::query()->where('status', 'pending')->where('updated_at', '<', now()->subHour())
        ->orderBy('id')->limit(100)->pluck('id');
    foreach ($pending as $id) {
        ProcessMedia::dispatch($id);
    }
    $this->info($pending->count().' stale pending assets queued.');
})->purpose('Requeue pending media after a queue or storage interruption');

Artisan::command('catalog:verify-renderers', function (RendererRegistry $registry): int {
    $missing = TemplateVersion::query()->whereNotIn('renderer_key', $registry->builtRenderers())
        ->distinct()->orderBy('renderer_key')->pluck('renderer_key');

    if ($missing->isNotEmpty()) {
        $this->error('Published template renderers missing from this build: '.$missing->implode(', '));

        return 1;
    }

    $this->info('All published template versions have deployed renderers.');

    return 0;
})->purpose('Check that published template versions still have compiled browser renderers');

Schedule::command('privacy:prune')->daily()->withoutOverlapping();
Schedule::command('privacy:purge-weddings')->hourly()->withoutOverlapping();
Artisan::command('privacy:purge-weddings {--dry-run}', function (\App\Modules\Marketing\WeddingRetention $retention): int {
    $counts=$retention->run((bool) $this->option('dry-run'));
    foreach ($counts as $key=>$count) $this->line($key.': '.$count);
    return $counts['media_pending'] > 0 ? 1 : 0;
})->purpose('Erase wedding records seven days after the final event day ends; respect legal holds');
Artisan::command('privacy:prune', function (\App\Modules\Marketing\PrivacyPruner $pruner): int {
    $pruner->run();
    $this->info('Expired analytics and preference evidence pruned.');
    return 0;
})->purpose('Apply bounded retention to first-party statistics and cookie preference evidence');

Artisan::command('privacy:cron-token', function (): int {
    $token=bin2hex(random_bytes(32));
    $this->line('Keep the following bearer token only in your cron service secret settings:');
    $this->line($token);
    $this->line('Put only this hash in the server environment, then run config:cache:');
    $this->line('PRIVACY_CRON_TOKEN_HASH='.hash('sha256',$token));
    $this->warn('This command does not edit .env or enable cleanup. Running it again generates a different token.');
    return 0;
})->purpose('Generate a dedicated cleanup bearer token and its server-side hash');

Artisan::command('cards:install-designs',function():int {\App\Modules\Cards\CardCatalog::install();$this->info('Card designs installed; existing prices, visibility and customer cards were preserved.');return self::SUCCESS;})->purpose('Install newly deployed invitation card designs.');
