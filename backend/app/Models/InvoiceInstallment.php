<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

final class InvoiceInstallment extends Model
{
    protected $fillable = [
        'invoice_id',
        'installment_number',
        'amount',
        'due_date',
        'status',
        'paid_at',
        'payment_id',
        'cheque_id',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'due_date' => 'date',
            'paid_at' => 'datetime',
        ];
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }
}
