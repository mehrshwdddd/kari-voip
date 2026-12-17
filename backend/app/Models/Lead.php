<?php

namespace App\Models;

use App\Traits\HasOwnershipScope;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Lead extends Model
{
    use HasOwnershipScope;

    protected $fillable = [
        'branch_id',
        'contact_id',
        'title',
        'contact_name',
        'phone',
        'email',
        'source',
        'stage_id',
        'assigned_user_id',
        'value_amount',
        'currency',
        'status',
        'priority',
        'next_follow_up_at',
        'last_activity_at',
        'notes',
        'converted_contact_id',
        'converted_at',
        'lost_reason',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'value_amount' => 'decimal:2',
            'next_follow_up_at' => 'datetime',
            'last_activity_at' => 'datetime',
            'converted_at' => 'datetime',
        ];
    }

    public function stage(): BelongsTo
    {
        return $this->belongsTo(LeadStage::class, 'stage_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class);
    }

    public function convertedContact(): BelongsTo
    {
        return $this->belongsTo(Contact::class, 'converted_contact_id');
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_user_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(LeadActivity::class)->latest('created_at');
    }
}
