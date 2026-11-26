<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\Api;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {

    // ===================== PUBLIC API =====================

    // Katalog
    Route::get('categories', [Api\CategoryController::class, 'index']);
    Route::get('products', [Api\ProductController::class, 'index']);
    Route::get('products/{slug}', [Api\ProductController::class, 'show']);
    Route::get('size-charts', [Api\SizeChartController::class, 'index']);
    Route::get('size-charts/{id}', [Api\SizeChartController::class, 'show'])->whereNumber('id');
    Route::get('materials', [Api\MaterialController::class, 'index']);

    // Knowledge base
    Route::get('knowledge-base', [Api\KnowledgeArticleController::class, 'index']);
    Route::get('knowledge-base/{slug}', [Api\KnowledgeArticleController::class, 'show']);

    // Info toko
    Route::get('store-info', [Api\StoreInfoController::class, 'index']);

    // Chat asisten AI "Elle"
    Route::post('chat/sessions', [Api\ChatSessionController::class, 'store']);
    Route::get('chat/sessions/{uuid}', [Api\ChatSessionController::class, 'show']);
    Route::post('chat/sessions/{uuid}/messages', [Api\ChatMessageController::class, 'store'])
        ->middleware('throttle:chat');
    Route::post('chat/sessions/{uuid}/handoff', [Api\ChatSessionController::class, 'handoff']);
    Route::post('chat/sessions/{uuid}/feedback', [Api\ChatFeedbackController::class, 'store']);

    // ===================== ADMIN API =====================

    Route::prefix('admin')->group(function (): void {
        Route::post('login', [Admin\AdminAuthController::class, 'login'])->middleware('throttle:login');

        Route::middleware(['auth:sanctum', 'admin'])->group(function (): void {
            Route::post('logout', [Admin\AdminAuthController::class, 'logout']);
            Route::get('me', [Admin\AdminAuthController::class, 'me']);

            Route::get('dashboard', [Admin\DashboardController::class, 'index']);

            // Akun admin
            Route::apiResource('users', Admin\AdminUserController::class);

            // Katalog
            Route::apiResource('categories', Admin\CategoryController::class);
            Route::apiResource('products', Admin\ProductController::class);
            Route::apiResource('materials', Admin\MaterialController::class);
            Route::apiResource('size-charts', Admin\SizeChartController::class)->parameters(['size-charts' => 'sizeChart']);

            // Varian & gambar produk
            Route::prefix('products/{product}')->group(function (): void {
                Route::apiResource('variants', Admin\ProductVariantController::class)->except(['show'])->shallow();
                Route::apiResource('images', Admin\ProductImageController::class)->except(['show'])->shallow();
            });

            // Knowledge base
            Route::apiResource('knowledge-base', Admin\KnowledgeArticleController::class)->parameters(['knowledge-base' => 'knowledgeArticle']);

            // Pengaturan toko (Info Toko)
            Route::get('settings', [Admin\SettingController::class, 'index']);
            Route::put('settings', [Admin\SettingController::class, 'update']);

            // Asisten AI: log percakapan & umpan balik
            Route::get('chat/sessions', [Admin\ChatSessionController::class, 'index']);
            Route::get('chat/sessions/{uuid}', [Admin\ChatSessionController::class, 'show']);
            Route::patch('chat/sessions/{uuid}', [Admin\ChatSessionController::class, 'update']);
            Route::post('chat/sessions/{uuid}/reply', [Admin\ChatSessionController::class, 'replyAsAdmin']);
            Route::get('chat/feedback', [Admin\ChatFeedbackController::class, 'index']);
        });
    });
});
