<?php

namespace Tests\Feature\Admin;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminCatalogCrudTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Sanctum::actingAs(User::factory()->admin()->create());
    }

    public function test_admin_can_create_update_and_delete_a_category(): void
    {
        $id = $this->postJson('/api/v1/admin/categories', ['name' => 'Rok Panjang'])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'rok-panjang')
            ->json('data.id');

        $this->putJson("/api/v1/admin/categories/{$id}", ['name' => 'Rok', 'is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);

        $this->deleteJson("/api/v1/admin/categories/{$id}")->assertOk();

        $this->assertDatabaseMissing('categories', ['id' => $id]);
    }

    public function test_category_with_products_cannot_be_deleted(): void
    {
        $product = Product::factory()->create();

        $this->deleteJson("/api/v1/admin/categories/{$product->category_id}")->assertUnprocessable();

        $this->assertDatabaseHas('categories', ['id' => $product->category_id]);
    }

    public function test_admin_can_create_update_and_delete_a_product(): void
    {
        $category = Category::factory()->create();

        $id = $this->postJson('/api/v1/admin/products', [
            'category_id' => $category->id,
            'name' => 'Kemeja Linen',
            'price' => 189000,
            'status' => 'active',
        ])->assertCreated()->assertJsonPath('data.slug', 'kemeja-linen')->json('data.id');

        $this->putJson("/api/v1/admin/products/{$id}", ['price' => 199000])
            ->assertOk()
            ->assertJsonPath('data.price', 199000);

        $this->deleteJson("/api/v1/admin/products/{$id}")->assertOk();

        $this->assertSoftDeleted('products', ['id' => $id]);
    }

    public function test_admin_product_list_can_be_filtered_by_search(): void
    {
        Product::factory()->create(['name' => 'Dress Bunga', 'slug' => 'dress-bunga']);
        Product::factory()->create(['name' => 'Celana Kulot', 'slug' => 'celana-kulot']);

        $this->getJson('/api/v1/admin/products?search=bunga')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Dress Bunga');
    }

    public function test_admin_can_upload_set_primary_and_delete_product_images(): void
    {
        Storage::fake('public');
        $product = Product::factory()->create();

        $first = $this->post("/api/v1/admin/products/{$product->id}/images", [
            'image' => UploadedFile::fake()->image('depan.jpg'),
            'is_primary' => '1',
        ], ['Accept' => 'application/json'])->assertCreated()->json('data.id');

        $second = $this->post("/api/v1/admin/products/{$product->id}/images", [
            'image' => UploadedFile::fake()->image('belakang.jpg'),
        ], ['Accept' => 'application/json'])->assertCreated()->json('data.id');

        $this->putJson("/api/v1/admin/products/{$product->id}/images/{$second}", ['is_primary' => true])->assertOk();

        $this->assertDatabaseHas('product_images', ['id' => $first, 'is_primary' => false]);
        $this->assertDatabaseHas('product_images', ['id' => $second, 'is_primary' => true]);

        $this->deleteJson("/api/v1/admin/products/{$product->id}/images/{$first}")->assertOk();

        $this->assertDatabaseMissing('product_images', ['id' => $first]);
    }
}
