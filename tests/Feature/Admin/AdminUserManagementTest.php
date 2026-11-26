<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminUserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_log_in_and_receive_a_token(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'secret-password']);

        $this->postJson('/api/v1/admin/login', ['email' => $admin->email, 'password' => 'secret-password'])
            ->assertOk()
            ->assertJsonStructure(['token', 'user' => ['id', 'email']]);
    }

    public function test_non_admin_cannot_log_in_to_admin_panel(): void
    {
        $user = User::factory()->create(['password' => 'secret-password']);

        $this->postJson('/api/v1/admin/login', ['email' => $user->email, 'password' => 'secret-password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_guests_and_non_admins_cannot_access_admin_users(): void
    {
        $this->getJson('/api/v1/admin/users')->assertUnauthorized();

        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/admin/users')->assertForbidden();
    }

    public function test_admin_can_list_only_admin_accounts(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->create();
        Sanctum::actingAs($admin);

        $this->getJson('/api/v1/admin/users')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.is_current', true);
    }

    public function test_admin_can_create_another_admin(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());

        $this->postJson('/api/v1/admin/users', [
            'name' => 'Staf Toko',
            'email' => 'staf@ellewins.test',
            'password' => 'password-baru',
        ])->assertCreated()->assertJsonPath('data.email', 'staf@ellewins.test');

        $created = User::query()->where('email', 'staf@ellewins.test')->firstOrFail();
        $this->assertTrue($created->isAdmin());
        $this->assertTrue(Hash::check('password-baru', $created->password));
    }

    public function test_creating_admin_validates_unique_email_and_password_length(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $this->postJson('/api/v1/admin/users', ['name' => 'X', 'email' => $admin->email, 'password' => 'short'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_admin_can_update_another_admin_and_password_is_optional(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $other = User::factory()->admin()->create(['password' => 'old-password']);

        $this->putJson("/api/v1/admin/users/{$other->id}", ['name' => 'Nama Baru', 'email' => $other->email, 'password' => null])
            ->assertOk()
            ->assertJsonPath('data.name', 'Nama Baru');

        $this->assertTrue(Hash::check('old-password', $other->fresh()->password));

        $this->putJson("/api/v1/admin/users/{$other->id}", ['password' => 'new-password'])->assertOk();

        $this->assertTrue(Hash::check('new-password', $other->fresh()->password));
    }

    public function test_admin_can_delete_another_admin(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $other = User::factory()->admin()->create();

        $this->deleteJson("/api/v1/admin/users/{$other->id}")->assertOk();

        $this->assertModelMissing($other);
    }

    public function test_admin_cannot_delete_own_account(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $this->deleteJson("/api/v1/admin/users/{$admin->id}")->assertUnprocessable();

        $this->assertModelExists($admin);
    }

    public function test_non_admin_users_are_not_reachable_through_admin_users_endpoint(): void
    {
        Sanctum::actingAs(User::factory()->admin()->create());
        $customer = User::factory()->create();

        $this->deleteJson("/api/v1/admin/users/{$customer->id}")->assertNotFound();
    }
}
