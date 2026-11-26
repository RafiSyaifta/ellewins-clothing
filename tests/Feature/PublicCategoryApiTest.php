<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCategoryApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_categories_are_served_from_a_warm_cache(): void
    {
        $category = Category::factory()->create(['name' => 'Kemeja', 'slug' => 'kemeja']);
        Product::factory()->for($category)->create();
        Category::factory()->create(['is_active' => false]);

        $this->getJson('/api/v1/categories')->assertOk()->assertJsonCount(1, 'data');

        $this->getJson('/api/v1/categories')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'kemeja')
            ->assertJsonPath('data.0.products_count', 1);
    }
}
