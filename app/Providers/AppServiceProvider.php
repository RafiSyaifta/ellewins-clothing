<?php

namespace App\Providers;

use App\Services\Ai\DeepSeekClient;
use App\Services\Ai\ElleAssistantService;
use App\Services\Ai\KnowledgeRetriever;
use App\Services\CatalogService;
use App\Services\ChatService;
use App\Services\StoreInfoService;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(DeepSeekClient::class, fn (): DeepSeekClient => DeepSeekClient::fromConfig());

        $this->app->singleton(StoreInfoService::class, fn (): StoreInfoService => new StoreInfoService);

        $this->app->singleton(KnowledgeRetriever::class, fn (): KnowledgeRetriever => new KnowledgeRetriever);

        $this->app->singleton(ElleAssistantService::class, fn ($app): ElleAssistantService => new ElleAssistantService(
            $app->make(DeepSeekClient::class),
            $app->make(KnowledgeRetriever::class),
            $app->make(StoreInfoService::class),
        ));

        $this->app->bind(ChatService::class, fn ($app): ChatService => new ChatService($app->make(ElleAssistantService::class)));

        $this->app->singleton(CatalogService::class, fn (): CatalogService => new CatalogService);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Rate limiting untuk endpoint chat AI & login admin (skala produksi).
        \Illuminate\Support\Facades\RateLimiter::for('chat', function ($request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(30)->by($request->ip().'|'.$request->route('uuid', ''));
        });

        \Illuminate\Support\Facades\RateLimiter::for('login', function ($request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(5)->by($request->ip().'|'.$request->input('email', ''));
        });
    }
}
