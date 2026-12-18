<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('game_runs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('player_name', 3);
            foreach (['score', 'level_reached', 'bricks_destroyed', 'max_combo', 'duration_seconds'] as $field) {
                $table->unsignedInteger($field);
            }
            $table->boolean('completed');
            $table->timestamp('created_at')->index();
            $table->index('score');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_runs');
    }
};
