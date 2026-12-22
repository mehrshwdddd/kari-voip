<?php

namespace App\Models;

use App\Enums\ContactSourceEnum;
use App\Enums\ContactStatusEnum;
use App\Traits\HasOwnershipScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * PII Encryption Strategy:
 *
 *   phone_primary (plain)       — kept for query performance (WHERE, scopeWherePhone, JOINs)
 *   phone_primary_encrypted     — Laravel encrypt() output, compliance store (can be wiped independently)
 *
 *   national_id (plain)         — kept for query/search performance
 *   national_id_encrypted       — Laravel encrypt() output, compliance store
 *
 * When an Iranian data protection audit requires wiping PII:
 *   → Truncate *_encrypted columns only
 *   → Plain columns remain for internal operations
 *   → Or wipe both for full GDPR-style right-to-be-forgotten
 */
final class Contact extends Model
{
    use HasFactory, HasOwnershipScope, SoftDeletes;

    protected $fillable = [
        'branch_id',
        'patient_code',
        'first_name',
        'last_name',
        'national_id',
        'phone_primary',
        'phone_secondary',
        'email',
        'gender',
        'birth_date',
        'avatar',
        'status',
        'no_show_count',
        'booking_restricted_until',
        'source',
        'assigned_user_id',
        'tags',
        'custom_fields',
        'credit_balance',
        'loyalty_points',
        'total_debt',
        'last_contact_at',
        'last_recall_at',
        'notes',
        'is_vip',
        'sms_consent',
        'created_by',
    ];

    protected $casts = [
        'phone_secondary' => 'array',
        'tags' => 'array',
        'custom_fields' => 'array',
        'credit_balance' => 'decimal:2',
        'loyalty_points' => 'integer',
        'total_debt' => 'decimal:2',
        'birth_date' => 'date',
        'last_contact_at' => 'datetime',
        'last_recall_at' => 'datetime',
        'is_vip' => 'boolean',
        'sms_consent' => 'boolean',
        'status' => ContactStatusEnum::class,
        'source' => ContactSourceEnum::class,
    ];

    protected $appends = ['full_name'];

    // ─── PII Encryption Accessors ───────────────────────────────────────────

    /**
     * national_id — dual column pattern.
     * Reading: decrypt from encrypted column, fallback to plain column.
     * Writing: store in both encrypted and plain columns.
     */
    public function nationalId(): Attribute
    {
        return Attribute::make(
            get: function ($value) {
                // $value = plain column (from Eloquent's normal hydration)
                $encrypted = $this->attributes['national_id_encrypted'] ?? null;
                if ($encrypted !== null && $encrypted !== '') {
                    try {
                        return decrypt($encrypted);
                    } catch (\Throwable) {
                        // Fall through to plain column
                    }
                }

                return $value;
            },
            set: function ($value) {
                if ($value === null || $value === '') {
                    $this->attributes['national_id_encrypted'] = null;

                    return null;
                }

                $this->attributes['national_id_encrypted'] = encrypt((string) $value);

                return (string) $value;
            },
        );
    }

    /**
     * phone_primary — dual column pattern (same as national_id).
     */
    public function phonePrimary(): Attribute
    {
        return Attribute::make(
            get: function ($value) {
                $encrypted = $this->attributes['phone_primary_encrypted'] ?? null;
                if ($encrypted !== null && $encrypted !== '') {
                    try {
                        return decrypt($encrypted);
                    } catch (\Throwable) {
                        // fall through
                    }
                }

                return $value;
            },
            set: function ($value) {
                if ($value === null || $value === '') {
                    $this->attributes['phone_primary_encrypted'] = null;

                    return null;
                }

                $this->attributes['phone_primary_encrypted'] = encrypt((string) $value);

                return (string) $value;
            },
        );
    }

    // ─── Computed ───────────────────────────────────────────────────────────

    protected function fullName(): Attribute
    {
        return Attribute::make(
            get: fn () => trim("{$this->first_name} {$this->last_name}"),
        );
    }

    // ─── Scopes ─────────────────────────────────────────────────────────────

    /**
     * Find by primary phone number.
     * Uses the plain column for direct DB comparison (encrypted values can't be WHERE-matched).
     */
    public function scopeWherePhone(Builder $query, string $phone): Builder
    {
        return $query->where(function (Builder $q) use ($phone): void {
            $q->where('phone_primary', $phone)
                ->orWhereJsonContains('phone_secondary', $phone);
        });
    }

    public function scopeByNationalId(Builder $query, ?string $nationalId): Builder
    {
        if ($nationalId === null) {
            return $query->whereRaw('1 = 0');
        }

        return $query->where(function (Builder $q) use ($nationalId): void {
            $q->where('national_id', $nationalId)
                ->orWhere('national_id_encrypted', encrypt($nationalId));
        });
    }

    // ─── Relationships ──────────────────────────────────────────────────────

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_user_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function tagPivots(): BelongsToMany
    {
        return $this->belongsToMany(ContactTag::class, 'contact_tag_pivot', 'contact_id', 'tag_id');
    }

    public function notesList(): HasMany
    {
        return $this->hasMany(ContactNote::class)->orderByDesc('is_pinned')->latest();
    }

    public function files(): HasMany
    {
        return $this->hasMany(ContactFile::class)->latest();
    }

    public function calls(): HasMany
    {
        return $this->hasMany(Call::class)->latest('started_at');
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class)->latest('starts_at');
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class)->latest('issue_date');
    }

    public function accountingLogs(): HasMany
    {
        return $this->hasMany(AccountingLog::class)->latest('created_at');
    }
}
