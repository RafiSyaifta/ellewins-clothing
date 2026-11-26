<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSizeChartRequest;
use App\Http\Resources\SizeChartResource;
use App\Models\SizeChart;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class SizeChartController extends Controller
{
    public function index(): JsonResponse
    {
        return SizeChartResource::collection(
            SizeChart::query()->with('rows')->with(['category', 'product'])->orderBy('id')->get()
        )->response();
    }

    public function store(StoreSizeChartRequest $request): JsonResponse
    {
        $data = $request->validated();
        $rows = $data['rows'] ?? null;
        unset($data['rows']);
        $data['unit'] ??= 'cm';

        $chart = DB::transaction(function () use ($data, $rows): SizeChart {
            $chart = SizeChart::query()->create($data);
            if (is_array($rows)) {
                $this->syncRows($chart, $rows);
            }

            return $chart;
        });

        return (new SizeChartResource($chart->load('rows')))->response()->setStatusCode(201);
    }

    public function show(SizeChart $sizeChart): SizeChartResource
    {
        return new SizeChartResource($sizeChart->load('rows'));
    }

    public function update(StoreSizeChartRequest $request, SizeChart $sizeChart): SizeChartResource
    {
        $data = $request->validated();
        $rows = $data['rows'] ?? null;
        unset($data['rows']);

        DB::transaction(function () use ($sizeChart, $data, $rows): void {
            $sizeChart->update($data);
            if (is_array($rows)) {
                $sizeChart->rows()->delete();
                $this->syncRows($sizeChart, $rows);
            }
        });

        return new SizeChartResource($sizeChart->fresh()->load('rows'));
    }

    public function destroy(SizeChart $sizeChart): JsonResponse
    {
        $sizeChart->delete();

        return response()->json(['message' => 'Size chart dihapus.']);
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function syncRows(SizeChart $chart, array $rows): void
    {
        foreach (array_values($rows) as $index => $row) {
            $chart->rows()->create([
                'size' => $row['size'],
                'chest_width' => $row['chest_width'] ?? null,
                'length' => $row['length'] ?? null,
                'recommendation' => $row['recommendation'] ?? null,
                'sort_order' => $row['sort_order'] ?? $index,
            ]);
        }
    }
}
