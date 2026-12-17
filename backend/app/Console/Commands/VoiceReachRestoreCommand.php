<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use ZipArchive;

class VoiceReachRestoreCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'voicereachos:restore
                            {file : Path (absolute, relative, or backup filename inside storage/app/backups) to the backup zip}
                            {--force : Overwrite existing database and files without confirmation}';

    /**
     * The console command description.
     */
    protected $description = 'بازیابی پایگاه داده و فایل‌های ضبط‌شده از نسخه پشتیبان VoiceReach OS';

    public function handle(): int
    {
        if (! class_exists(ZipArchive::class)) {
            $this->error('اکستنشن zip بر روی PHP نصب نیست.');

            return self::FAILURE;
        }

        $archivePath = $this->resolveArchivePath((string) $this->argument('file'));
        if ($archivePath === null) {
            $this->error('فایل نسخه پشتیبان یافت نشد.');

            return self::FAILURE;
        }

        $zip = new ZipArchive;
        if ($zip->open($archivePath) !== true) {
            $this->error('امکان باز کردن فایل نسخه پشتیبان وجود ندارد.');

            return self::FAILURE;
        }

        try {
            $metadataRaw = $zip->getFromName('backup_metadata.json');
            if ($metadataRaw === false) {
                $this->error('فایل نسخه پشتیبان معتبر نیست: backup_metadata.json پیدا نشد.');

                return self::FAILURE;
            }

            $metadata = json_decode($metadataRaw, true);
            if (! is_array($metadata) || ($metadata['app'] ?? null) !== 'VoiceReach OS') {
                $this->error('این فایل، نسخه پشتیبان معتبر VoiceReach OS نیست.');

                return self::FAILURE;
            }

            $force = (bool) $this->option('force');
            $restored = [];

            // 1. Restore SQLite database
            $sqliteContents = $zip->getFromName('database/database.sqlite');
            if ($sqliteContents !== false) {
                if (config('database.default') !== 'sqlite') {
                    $this->warn('پایگاه داده فعلی sqlite نیست؛ بخش دیتابیس نادیده گرفته شد.');
                } else {
                    $targetPath = (string) config('database.connections.sqlite.database');
                    if ($targetPath === '' || $targetPath === ':memory:') {
                        $this->error('مسیر پایگاه داده sqlite قابل بازیابی نیست.');

                        return self::FAILURE;
                    }

                    if (File::exists($targetPath) && ! $force) {
                        $this->error('پایگاه داده مقصد از قبل وجود دارد. برای جایگزینی از --force استفاده کنید.');

                        return self::FAILURE;
                    }

                    $dir = dirname($targetPath);
                    if (! File::isDirectory($dir)) {
                        File::makeDirectory($dir, 0755, true, true);
                    }

                    File::put($targetPath, $sqliteContents);
                    $restored[] = 'database';
                }
            }

            // 1.5 Restore MySQL dump when available
            $mysqlDump = $zip->getFromName('database/mysql.sql');
            if ($mysqlDump !== false && config('database.default') === 'mysql') {
                try {
                    $mysql = config('database.connections.mysql');
                    $result = Process::timeout(300)
                        ->input($mysqlDump)
                        ->run([
                            'mysql',
                            '-h', (string) ($mysql['host'] ?? '127.0.0.1'),
                            '-P', (string) ($mysql['port'] ?? '3306'),
                            '-u', (string) ($mysql['username'] ?? 'root'),
                            '-p'.(string) ($mysql['password'] ?? ''),
                            (string) ($mysql['database'] ?? ''),
                        ]);

                    if ($result->successful()) {
                        $restored[] = 'mysql database';
                    } else {
                        $this->warn('بازیابی MySQL با خطا مواجه شد: '.$result->errorOutput());
                    }
                } catch (\Throwable $e) {
                    $this->warn('بازیابی MySQL انجام نشد: '.$e->getMessage());
                }
            }

            // 2. Restore recordings
            $recordingsPath = storage_path('app/recordings');
            $restoredFiles = 0;
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $name = $zip->getNameIndex($i);
                if (! is_string($name) || ! str_starts_with($name, 'recordings/')) {
                    continue;
                }

                $relative = substr($name, strlen('recordings/'));
                if ($relative === '' || str_contains($relative, '..')) {
                    continue;
                }

                $destination = $recordingsPath.DIRECTORY_SEPARATOR.$relative;
                if (File::exists($destination) && ! $force) {
                    continue;
                }

                $contents = $zip->getFromIndex($i);
                if ($contents === false) {
                    continue;
                }

                $dir = dirname($destination);
                if (! File::isDirectory($dir)) {
                    File::makeDirectory($dir, 0755, true, true);
                }

                File::put($destination, $contents);
                $restoredFiles++;
            }

            if ($restoredFiles > 0) {
                $restored[] = "{$restoredFiles} recording file(s)";
            }

            $this->info('بازیابی نسخه پشتیبان با موفقیت انجام شد.'.($restored !== [] ? ' موارد بازیابی‌شده: '.implode(', ', $restored) : ' موردی برای بازیابی یافت نشد.'));

            return self::SUCCESS;
        } finally {
            $zip->close();
        }
    }

    private function resolveArchivePath(string $file): ?string
    {
        $candidates = [
            $file,
            storage_path('app/backups/'.basename($file)),
        ];

        foreach ($candidates as $candidate) {
            if (File::isFile($candidate)) {
                return $candidate;
            }
        }

        return null;
    }
}
