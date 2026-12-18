<?php

use App\Http\Controllers\RunController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'Welcome')->name('home');

Route::middleware('throttle:60,1')->group(function () {
    Route::get('/leaderboard', [RunController::class, 'leaderboard'])->name('leaderboard');
    Route::get('/scores', [RunController::class, 'index']);
    Route::post('/runs', [RunController::class, 'start']);
    Route::post('/scores', [RunController::class, 'store']);
});
