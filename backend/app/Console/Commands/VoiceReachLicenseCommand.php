<?php

namespace App\Console\Commands;

use App\Services\Licensing\LicenseVerifierService;
use Illuminate\Console\Command;

final class VoiceReachLicenseCommand extends Command
{
    protected $signature = 'voicereachos:license
                            {--generate-keys : Generate a new seller Ed25519 keypair}
                            {--sign : Issue a signed customer license key}
                            {--secret= : Seller base64 Ed25519 secret key (for --sign)}
                            {--customer=Customer : Buyer organization name}
                            {--domain= : Allowed deployment domain}
                            {--max-branches=5 : Maximum allowed branches}
                            {--days=365 : Validity duration in days}';

    protected $description = 'تولید جفت کلید Ed25519 فروشنده و صدور کلید لایسنس آفلاین برای خریداران VoiceReach OS';

    public function handle(): int
    {
        if ($this->option('generate-keys')) {
            $keys = LicenseVerifierService::generateKeyPair();
            $this->info('جفت کلید Ed25519 با موفقیت تولید شد:');
            $this->line('VOICEREACH_LICENSE_PUBLIC_KEY='.$keys['public_key']);
            $this->warn('SELLER_SECRET_KEY (نزد خودتان امن نگه دارید)='.$keys['secret_key']);

            return self::SUCCESS;
        }

        if ($this->option('sign')) {
            $secret = (string) $this->option('secret');
            if ($secret === '') {
                $this->error('برای امضای لایسنس، وارد کردن --secret الزامی است.');

                return self::FAILURE;
            }

            $payload = [
                'customer' => (string) $this->option('customer'),
                'domain' => $this->option('domain') ?: null,
                'max_branches' => max(1, (int) $this->option('max-branches')),
                'issued_at' => now()->toIso8601String(),
                'expires_at' => now()->addDays(max(1, (int) $this->option('days')))->toDateString(),
            ];

            $token = LicenseVerifierService::signPayload($payload, $secret);
            $this->info('کلید لایسنس تجاری امضاشده برای مشتری:');
            $this->line('VOICEREACH_LICENSE_ENFORCE=true');
            $this->line('VOICEREACH_LICENSE_KEY='.$token);

            return self::SUCCESS;
        }

        $this->info('استفاده: php artisan voicereachos:license --generate-keys  یا  --sign --secret=... --customer=... --domain=...');

        return self::SUCCESS;
    }
}
