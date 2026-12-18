<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ScoresTest extends TestCase
{
    use RefreshDatabase;

    public function test_scores_require_a_valid_single_use_ticket(): void
    {
        $row = ['player_name' => 'JUS', 'score' => 100, 'level_reached' => 1, 'max_combo' => 1, 'bricks_destroyed' => 1, 'duration_seconds' => 1];
        $this->postJson('/scores', $row + ['ticket' => 'fake'])->assertUnprocessable();
        $row['ticket'] = $this->postJson('/runs')->assertOk()->json('ticket');
        $this->postJson('/scores', array_replace($row, ['score' => 999999]))->assertUnprocessable();
        $this->postJson('/scores', $row)->assertNoContent();
        $this->postJson('/scores', $row)->assertConflict();
        $this->getJson('/scores?period=daily')->assertJsonPath('0.player_name', 'JUS');
        $this->travel(8)->days();
        $this->getJson('/scores?period=weekly')->assertJsonCount(0);
        $this->getJson('/scores')->assertJsonCount(1);
    }

    public function test_leaderboard_ranks_runs_from_different_players(): void
    {
        foreach (['JUS' => 100, 'MAX' => 300] as $name => $score) {
            $ticket = $this->postJson('/runs')->json('ticket');
            $this->postJson('/scores', ['player_name' => $name, 'score' => $score, 'level_reached' => 1, 'max_combo' => 1, 'bricks_destroyed' => $score / 100, 'duration_seconds' => 1, 'ticket' => $ticket])->assertNoContent();
            $this->flushSession();
        }
        $this->get('/leaderboard')->assertOk()->assertInertia(fn ($page) => $page
            ->component('Leaderboard')->has('scores', 2)
            ->where('scores.0.player_name', 'MAX')->where('scores.1.player_name', 'JUS'));
        $this->travel(2)->days();
        $this->get('/leaderboard?period=daily')->assertInertia(fn ($page) => $page->has('scores', 0));
    }
}
