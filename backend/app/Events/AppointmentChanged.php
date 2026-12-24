<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Broadcasts appointment changes on the branch private channel so open
 * calendars (and the waiting-room wallboard) can refresh live via Reverb.
 */
final class AppointmentChanged implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public readonly int $appointmentId,
        public readonly int|string|null $branchId,
        public readonly string $action,
    ) {}

    public function broadcastOn(): PrivateChannel
    {
        $branch = $this->branchId === null || $this->branchId === '' ? 'central' : (string) $this->branchId;

        return new PrivateChannel('branch.'.$branch);
    }

    public function broadcastAs(): string
    {
        return 'appointment.changed';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'appointment_id' => $this->appointmentId,
            'branch_id' => $this->branchId,
            'action' => $this->action,
        ];
    }
}
