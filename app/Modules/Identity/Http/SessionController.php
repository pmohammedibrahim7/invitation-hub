<?php

namespace App\Modules\Identity\Http;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SessionController
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json(['data' => [
            'id' => $user->getKey(),
            'name' => $user->name,
            'email' => $user->email,
        ]])->header('Cache-Control', 'private, no-store');
    }
}
