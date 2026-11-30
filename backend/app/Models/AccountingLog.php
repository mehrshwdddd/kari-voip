<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class AccountingLog extends Model
{
    use HasFactory;

    public $timestamps = false;

    protected $fillable = [
        'branch_id',
        'reference_type',
        'reference_id',
        'contact_id',
        'debit',
        'credit',
        'balance_after',
        'description',
        'created_by',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'debit' => 'decimal:2',
            'credit' => 'decimal:2',
            'balance_after' => 'decimal:2',
            'created_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        self::updating(function (): void {
            throw new \RuntimeException('دفتر کل حسابداری غیرقابل ویرایش (Immutable) است. برای اصلاح، سند برگشتی ثبت کنید.');
        });

        self::deleting(function (): void {
            throw new \RuntimeException('حذف رکوردهای دفتر کل حسابداری مجاز نیست.');
        });
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
