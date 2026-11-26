<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Services\StoreInfoService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function __construct(private readonly StoreInfoService $storeInfo) {}

    public function index(Request $request): JsonResponse
    {
        $group = $request->string('group', 'store')->toString();

        return response()->json(['data' => Setting::query()->where('group', $group)->orderBy('key')->get(['key', 'value', 'group'])]);
    }

    /**
     * Perbarui pengaturan (mis. Info Toko). Terima key-value.
     */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'settings' => ['required', 'array'],
            'settings.*' => ['nullable', 'string'],
            'group' => ['nullable', 'string', 'max:50'],
        ]);

        $group = $data['group'] ?? 'store';

        foreach ($data['settings'] as $key => $value) {
            Setting::set((string) $key, $value, $group);
        }

        $this->storeInfo->forgetCache();

        return response()->json(['message' => 'Pengaturan disimpan.', 'data' => Setting::query()->where('group', $group)->orderBy('key')->get(['key', 'value', 'group'])]);
    }
}
