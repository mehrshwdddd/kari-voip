<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

final class ServicePackage extends Model
{
    protected $fillable = ['branch_id', 'name', 'description', 'discount_percent', 'total_price', 'is_active'];

    protected function casts(): array
    {
        return [
            'discount_percent' => 'float',
            'total_price' => 'float',
            'is_active' => 'boolean',
        ];
    }

    public function items(): array
    {
        return DB::table('service_package_items')
            ->join('services', 'services.id', '=', 'service_package_items.service_id')
            ->where('service_package_items.package_id', $this->id)
            ->select('service_package_items.*', 'services.name as service_name', 'services.duration_minutes')
            ->get()
            ->all();
    }
}
