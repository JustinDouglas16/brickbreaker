<?php

namespace Tests\Feature;

use Tests\TestCase;

class GameRoutesTest extends TestCase
{
    public function test_only_game_scores_and_health_check_are_registered(): void
    {
        $routes = collect(app('router')->getRoutes()->getRoutes())
            ->map(fn ($route) => implode('|', $route->methods()).' '.$route->uri());

        $this->assertEqualsCanonicalizing(['GET|HEAD /', 'GET|HEAD up', 'GET|HEAD leaderboard', 'GET|HEAD scores', 'POST runs', 'POST scores'], $routes->all());
        $this->get('/up')->assertOk();
        $this->get('/login')->assertNotFound();
        $this->post('/register')->assertNotFound();
    }
}
