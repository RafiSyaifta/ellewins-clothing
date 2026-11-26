<?php

namespace App\Services\Ai;

use Illuminate\Support\Facades\Http;

/**
 * Thin wrapper di sekitar DeepSeek Chat Completions API (kompatibel OpenAI).
 *
 * @see https://api-docs.deepseek.com/
 */
class DeepSeekClient
{
    public function __construct(
        private readonly string $apiKey,
        private readonly string $baseUrl,
        private readonly string $model,
        private readonly int $maxTokens = 1024,
        private readonly float $temperature = 0.3,
        private readonly int $timeout = 30,
    ) {}

    public static function fromConfig(): self
    {
        $config = config('services.deepseek', []);

        return new self(
            apiKey: (string) ($config['api_key'] ?? ''),
            baseUrl: rtrim((string) ($config['base_url'] ?? 'https://api.deepseek.com'), '/'),
            model: (string) ($config['model'] ?? 'deepseek-chat'),
            maxTokens: (int) ($config['max_tokens'] ?? 1024),
            temperature: (float) ($config['temperature'] ?? 0.3),
            timeout: (int) ($config['timeout'] ?? 30),
        );
    }

    public function isConfigured(): bool
    {
        return $this->apiKey !== '';
    }

    public function model(): string
    {
        return $this->model;
    }

    /**
     * Kirim percakapan ke DeepSeek dan kembalikan payload respons mentah.
     *
     * @param  array<int, array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     *
     * @throws DeepSeekException
     */
    public function chat(array $messages, array $options = []): array
    {
        if (! $this->isConfigured()) {
            throw new DeepSeekException('DeepSeek API key belum dikonfigurasi.');
        }

        $payload = array_merge([
            'model' => $this->model,
            'messages' => array_values($messages),
            'max_tokens' => $this->maxTokens,
            'temperature' => $this->temperature,
            'stream' => false,
        ], $options);

        $response = Http::withToken($this->apiKey)
            ->acceptJson()
            ->asJson()
            ->timeout($this->timeout)
            ->retry(2, 250, throw: false)
            ->post($this->baseUrl.'/chat/completions', $payload);

        if ($response->failed()) {
            throw new DeepSeekException(
                'DeepSeek API error ['.$response->status().']: '.$response->body()
            );
        }

        /** @var array<string, mixed> $json */
        $json = $response->json() ?? [];

        return $json;
    }

    /**
     * Ambil konten teks pertama dari respons chat completion.
     *
     * @param  array<string, mixed>  $response
     */
    public function extractContent(array $response): string
    {
        return (string) data_get($response, 'choices.0.message.content', '');
    }
}
