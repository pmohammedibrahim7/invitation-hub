<?php

namespace Tests\Feature;

use App\Modules\Identity\Application\OperatorDetails;
use App\Modules\Identity\Application\ProvisionOperator;
use App\Modules\Identity\Infrastructure\User;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class CustomAdminPathTest extends TestCase
{
    use RefreshDatabase;

    public function createApplication(): Application
    {
        $previous = $_ENV['ADMIN_PATH'] ?? null;
        $_ENV['ADMIN_PATH'] = 'private-studio';

        try {
            return parent::createApplication();
        } finally {
            if ($previous === null) {
                unset($_ENV['ADMIN_PATH']);
            } else {
                $_ENV['ADMIN_PATH'] = $previous;
            }
        }
    }

    public function test_configured_path_moves_admin_pages_and_fortify_routes(): void
    {
        $this->withoutVite();
        $this->get('/admin/login')->assertNotFound();
        $this->get('/admin')->assertNotFound();
        $this->postJson('/admin/login')->assertNotFound();
        $this->get('/private-studio')->assertRedirect('/private-studio/login');
        $this->get('/private-studio/login')->assertOk()
            ->assertSee('data-admin-path="/private-studio"', false)->assertHeader('X-Robots-Tag', 'noindex');
        $this->get('/private-studio/forgot-password')->assertOk()->assertSee('/private-studio/login');
        $this->postJson('/private-studio/login', ['email' => 'owner@example.test', 'password' => 'wrong'])
            ->assertUnprocessable();
        $this->get('/api/v1/admin/access')->assertUnauthorized()->assertHeaderMissing('Location');
        $this->get('/robots.txt')->assertOk()->assertDontSee('private-studio');
    }

    public function test_module_and_second_factor_checks_use_the_configured_path(): void
    {
        $this->withoutVite();
        app(ProvisionOperator::class)->handle(new OperatorDetails('Owner', 'owner@example.test', 'StrongPass1234'));
        $operator = User::sole();
        $operator->forceFill(['two_factor_secret' => encrypt('example-secret'), 'two_factor_confirmed_at' => now()])->save();

        $this->actingAs($operator)->getJson('/private-studio/user/two-factor-secret-key')->assertForbidden();
        $this->withSession(['identity.verified_factor' => hash('sha256', $operator->two_factor_secret)])
            ->get('/private-studio/settings/business')->assertOk()->assertHeader('X-Robots-Tag', 'noindex');
    }
}
