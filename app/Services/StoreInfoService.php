<?php

namespace App\Services;

use App\Models\KnowledgeArticle;
use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

class StoreInfoService
{
    /**
     * @return array<string, mixed>
     */
    public function all(): array
    {
        return Cache::remember('store_info', 300, function (): array {
            $settings = Setting::query()->where('group', 'store')->pluck('value', 'key')->toArray();

            $storeInfoArticles = KnowledgeArticle::query()
                ->active()
                ->where('type', KnowledgeArticle::TYPE_STORE_INFO)
                ->orderBy('sort_order')
                ->get(['title', 'content'])
                ->toArray();

            return [
                'name' => $settings['store_name'] ?? config('app.name', 'Ellewins'),
                'tagline' => $settings['tagline'] ?? null,
                'whatsapp_number' => $settings['whatsapp_number'] ?? null,
                'whatsapp_url' => $this->whatsappUrl($settings['whatsapp_number'] ?? null, $settings['whatsapp_url'] ?? null),
                'address' => $settings['address'] ?? null,
                'city' => $settings['city'] ?? null,
                'hours' => $settings['hours'] ?? null,
                'email' => $settings['email'] ?? null,
                'instagram' => $settings['instagram'] ?? null,
                'currency' => $settings['currency'] ?? 'IDR',
                'settings' => $settings,
                'info_articles' => $storeInfoArticles,
            ];
        });
    }

    public function whatsappUrl(?string $number, ?string $fallbackUrl = null): ?string
    {
        if ($fallbackUrl) {
            return $fallbackUrl;
        }

        if (! $number) {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $number) ?? '';

        // Normalisasi nomor Indonesia: 08xx -> 628xx
        if (str_starts_with($digits, '0')) {
            $digits = '62'.substr($digits, 1);
        }

        return $digits !== '' ? 'https://wa.me/'.$digits : null;
    }

    public function forgetCache(): void
    {
        Cache::forget('store_info');
    }
}
