<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\StoreInfoService;
use Illuminate\Http\JsonResponse;

class StoreInfoController extends Controller
{
    public function __construct(private readonly StoreInfoService $storeInfo) {}

    public function index(): JsonResponse
    {
        return response()->json(['data' => $this->storeInfo->all()]);
    }
}
