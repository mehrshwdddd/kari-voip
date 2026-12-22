<?php

namespace App\Http\Controllers;

use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;

abstract class Controller
{
    use AuthorizesRequests;

    /**
     * Clamp client-supplied page size to a safe range to prevent memory abuse.
     */
    protected function perPage(Request $request, int $default = 20, int $max = 100): int
    {
        $requested = $request->integer('per_page', $default);

        return max(1, min($max, $requested));
    }
}
