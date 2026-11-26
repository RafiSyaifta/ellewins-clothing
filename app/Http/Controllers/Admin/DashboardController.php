<?php

namespace App\Http\Controllers\Admin;

use App\Enums\QuestionCategory;
use App\Http\Controllers\Controller;
use App\Models\ChatFeedback;
use App\Models\ChatMessage;
use App\Models\ChatSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $today = now()->startOfDay();

        $sessionsToday = ChatSession::query()
            ->where(fn ($q) => $q->where('created_at', '>=', $today)->orWhere('last_message_at', '>=', $today))
            ->count();

        $userMessagesToday = ChatMessage::query()
            ->where('role', ChatMessage::ROLE_USER)
            ->where('created_at', '>=', $today)
            ->count();

        // Sesi hari ini yang punya minimal satu balasan AI dan TIDAK dialihkan ke admin.
        $aiAnsweredToday = ChatSession::query()
            ->where(fn ($q) => $q->where('created_at', '>=', $today)->orWhere('last_message_at', '>=', $today))
            ->whereNotIn('status', [ChatSession::STATUS_WAITING_ADMIN, ChatSession::STATUS_ADMIN])
            ->whereHas('messages', fn ($q) => $q->where('role', ChatMessage::ROLE_ASSISTANT)->where('created_at', '>=', $today))
            ->count();

        $handedOffToday = ChatSession::query()
            ->where(fn ($q) => $q->where('created_at', '>=', $today)->orWhere('last_message_at', '>=', $today))
            ->whereIn('status', [ChatSession::STATUS_WAITING_ADMIN, ChatSession::STATUS_ADMIN])
            ->count();

        $feedbackToday = ChatFeedback::query()->where('created_at', '>=', $today);
        $feedbackTotal = (clone $feedbackToday)->count();
        $feedbackPositive = (clone $feedbackToday)->where('rating', ChatFeedback::RATING_UP)->count();

        $avgResponseMs = ChatMessage::query()
            ->where('role', ChatMessage::ROLE_ASSISTANT)
            ->whereNotNull('response_time_ms')
            ->where('created_at', '>=', $today)
            ->avg('response_time_ms');

        return response()->json([
            'summary' => [
                'percakapan_hari_ini' => $sessionsToday,
                'pertanyaan_hari_ini' => $userMessagesToday,
                'dijawab_oleh_ai' => $aiAnsweredToday,
                'dijawab_oleh_ai_persen' => $sessionsToday > 0 ? (int) round($aiAnsweredToday / max($sessionsToday, 1) * 100) : 0,
                'dialihkan_ke_admin' => $handedOffToday,
                'umpan_balik_positif_persen' => $feedbackTotal > 0 ? (int) round($feedbackPositive / $feedbackTotal * 100) : 0,
                'umpan_balik_total' => $feedbackTotal,
                'rata_rata_respons_ms' => (int) round($avgResponseMs ?? 0),
                'menunggu_admin' => ChatSession::query()->where('status', ChatSession::STATUS_WAITING_ADMIN)->count(),
            ],
            'kategori' => $this->categoryDistribution(),
            'percakapan_terbaru' => $this->recentConversations(),
            'perlu_dilengkapi' => $this->knowledgeGaps(),
        ]);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function categoryDistribution(): array
    {
        $counts = ChatMessage::query()
            ->where('role', ChatMessage::ROLE_USER)
            ->whereNotNull('category')
            ->groupBy('category')
            ->select('category', DB::raw('COUNT(*) as total'))
            ->pluck('total', 'category');

        $max = max($counts->max() ?? 0, 1);

        return collect(QuestionCategory::cases())->map(fn (QuestionCategory $c): array => [
            'kode' => $c->value,
            'label' => $c->label(),
            'total' => (int) ($counts[$c->value] ?? 0),
            'persen' => (int) round(((int) ($counts[$c->value] ?? 0)) / $max * 100),
            'ke_admin' => $c->requiresHumanHandoff(),
        ])->sortByDesc('total')->values()->all();
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function recentConversations(): array
    {
        return ChatSession::query()
            ->with('messages')
            ->orderByDesc('last_message_at')
            ->orderByDesc('id')
            ->limit(10)
            ->get()
            ->map(function (ChatSession $session): array {
                $firstUser = $session->messages->firstWhere('role', ChatMessage::ROLE_USER);
                $lastAssistant = $session->messages->where('role', ChatMessage::ROLE_ASSISTANT)->last();
                $category = $lastAssistant?->category ?? $firstUser?->category;

                return [
                    'uuid' => $session->uuid,
                    'waktu' => ($session->last_message_at ?? $session->created_at)->format('H.i'),
                    'pertanyaan' => $firstUser?->content,
                    'kategori' => $category,
                    'status' => $session->status,
                    'status_label' => in_array($session->status, [ChatSession::STATUS_WAITING_ADMIN, ChatSession::STATUS_ADMIN], true) ? 'Ke admin' : 'Dijawab AI',
                    'respons_ms' => $lastAssistant?->response_time_ms,
                ];
            })->all();
    }

    /**
     * @return array<int, string>
     */
    private function knowledgeGaps(): array
    {
        $gaps = [];

        // Pertanyaan yang mendapat balasan fallback (data tidak tersedia).
        $fallbackQuestions = ChatMessage::query()
            ->where('role', ChatMessage::ROLE_ASSISTANT)
            ->where('status', ChatMessage::STATUS_FALLBACK)
            ->latest()
            ->limit(3)
            ->get();

        foreach ($fallbackQuestions as $msg) {
            $gaps[] = 'Pertanyaan tanpa data lengkap (sesi #'.$msg->chat_session_id.')';
        }

        // Sesi yang dialihkan ke admin.
        $handedOff = ChatSession::query()
            ->where('status', ChatSession::STATUS_WAITING_ADMIN)
            ->latest('last_message_at')
            ->limit(3)
            ->get();

        foreach ($handedOff as $session) {
            $gaps[] = 'Perlu admin: '.($session->handoff_reason ?? 'K8 Transaksi');
        }

        return array_slice($gaps, 0, 5);
    }
}
