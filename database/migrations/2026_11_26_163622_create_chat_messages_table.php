<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('chat_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('chat_session_id')->constrained('chat_sessions')->cascadeOnUpdate()->cascadeOnDelete();
            // Role: user | assistant | admin | system
            $table->string('role');
            $table->longText('content');
            // Kategori pertanyaan K1..K8 (diisi untuk pesan user).
            $table->string('category')->nullable();
            $table->json('metadata')->nullable();
            // Waktu balas AI dalam milidetik (untuk metrik di dasbor admin).
            $table->unsignedInteger('response_time_ms')->nullable();
            // Status balasan AI: ok | fallback | error
            $table->string('status')->nullable();
            $table->timestamps();

            $table->index(['chat_session_id', 'created_at']);
            $table->index(['role', 'created_at']);
            $table->index('category');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('chat_messages');
    }
};
