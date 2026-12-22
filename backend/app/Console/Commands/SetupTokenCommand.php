<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Str;

class SetupTokenCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'voicereachos:setup-token {--fresh : Generate a new token even if one exists}';

    /**
     * The console command description.
     */
    protected $description = 'تولید توکن یک‌بارمصرف برای جادوگر نصب امن سامانه';

    public function handle(): int
    {
        $path = storage_path('framework/setup.token');
        $directory = dirname($path);

        if (! is_dir($directory)) {
            mkdir($directory, 0755, true);
        }

        if (is_file($path) && ! $this->option('fresh')) {
            $this->warn('توکن نصب از قبل وجود دارد. برای تولید توکن جدید از --fresh استفاده کنید.');

            return self::SUCCESS;
        }

        $token = Str::random(48);
        file_put_contents($path, $token);
        @chmod($path, 0600);

        $this->info('توکن نصب سامانه (این مقدار را در فرم نصب وارد کنید):');
        $this->line($token);
        $this->comment('پس از تکمیل نصب، این توکن به‌صورت خودکار حذف می‌شود.');

        return self::SUCCESS;
    }
}
