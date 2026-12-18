<?php

namespace App\Http\Controllers;

use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;

class RunController extends Controller
{
    public function start()
    {
        return ['ticket' => Crypt::encryptString(Str::uuid().'|'.time())];
    }

    public function leaderboard(Request $request)
    {
        return Inertia::render('Leaderboard', [
            'scores' => $this->index($request),
            'period' => $request->query('period', 'all'),
        ]);
    }

    public function index(Request $request)
    {
        $since = match ($request->query('period')) {
            'daily' => today(),'weekly' => now()->startOfWeek(1),default => null
        };

        return DB::table('game_runs')->when($since, fn ($q) => $q->where('created_at', '>=', $since))
            ->orderByDesc('score')->orderBy('created_at')->orderBy('id')->limit(10)->get(['player_name', 'score', 'level_reached']);
    }

    public function store(Request $request)
    {
        $row = $request->validate([
            'player_name' => ['required', 'regex:/\A[A-Z]{3}\z/'],
            'score' => 'required|integer|min:100|max:2147483647',
            'level_reached' => 'required|integer|between:1,100000',
            'bricks_destroyed' => 'required|integer|between:1,10000000',
            'max_combo' => 'required|integer|min:1|lte:bricks_destroyed',
            'duration_seconds' => 'required|integer|between:1,86400',
        ]);
        try {
            [$id,$start] = explode('|', Crypt::decryptString($request->validate(['ticket' => 'required|string|max:1024'])['ticket']));
        } catch (DecryptException) {
            abort(422);
        }
        $age = time() - (int) $start;
        $n = $row['level_reached'];
        $hits = $row['bricks_destroyed'];
        abort_if($age > 86400 || $row['duration_seconds'] > $age + 3 || $age < 2 * ($n - 1) || $hits > 100 * $n || $hits < 4 * ($n - 1) || $row['score'] > 5000 * $hits + 1500 * $n + 5000 || $row['score'] % 100, 422);
        $inserted = DB::table('game_runs')->insertOrIgnore($row + ['id' => $id, 'completed' => $n > 30, 'created_at' => now()]);
        abort_unless($inserted, 409);

        return response()->noContent();
    }
}
