<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\Billing\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

final class PaymentGatewayController extends Controller
{
    public function __construct(
        private readonly PaymentService $paymentService
    ) {}

    /**
     * Public callback/webhook endpoint for Iranian payment gateways.
     * Verifies the transaction with the gateway before recording the payment.
     */
    public function callback(Request $request, string $gateway): JsonResponse
    {
        try {
            $result = $this->paymentService->verifyGatewayCallback($gateway, $request->all());
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'errors' => $e->errors(),
            ], 422);
        }

        $status = $result['success'] ? 200 : 422;

        return response()->json($result, $status);
    }
}
