<?php

use Illuminate\Support\Facades\Route;

// Health check Laravel default ada di /up.

// SPA React (Laravel hanya melayani shell + fallback route).
Route::view('/', 'app');

Route::get('/{any}', fn () => view('app'))
    ->where('any', '^(?!api(/|$)).*$')
    ->name('spa');
