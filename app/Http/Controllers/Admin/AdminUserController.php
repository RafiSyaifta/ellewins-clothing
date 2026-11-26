<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreAdminUserRequest;
use App\Http\Requests\UpdateAdminUserRequest;
use App\Http\Resources\AdminUserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Kelola akun admin panel (CRUD).
 */
class AdminUserController extends Controller
{
    public function index(): JsonResponse
    {
        return AdminUserResource::collection(
            User::query()->where('is_admin', true)->orderBy('name')->get()
        )->response();
    }

    public function store(StoreAdminUserRequest $request): JsonResponse
    {
        $user = User::query()->create([
            ...$request->validated(),
            'is_admin' => true,
        ]);

        return (new AdminUserResource($user))->response()->setStatusCode(201);
    }

    public function show(User $user): AdminUserResource
    {
        abort_unless($user->isAdmin(), 404);

        return new AdminUserResource($user);
    }

    public function update(UpdateAdminUserRequest $request, User $user): AdminUserResource
    {
        abort_unless($user->isAdmin(), 404);

        $data = $request->validated();

        if (blank($data['password'] ?? null)) {
            unset($data['password']);
        }

        $user->update($data);

        if (isset($data['password']) && ! $request->user()->is($user)) {
            $user->tokens()->delete();
        }

        return new AdminUserResource($user->fresh());
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        abort_unless($user->isAdmin(), 404);

        if ($request->user()->is($user)) {
            return response()->json(['message' => 'Anda tidak dapat menghapus akun Anda sendiri.'], 422);
        }

        if (User::query()->where('is_admin', true)->count() <= 1) {
            return response()->json(['message' => 'Minimal harus ada satu akun admin.'], 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(['message' => 'Akun admin dihapus.']);
    }
}
