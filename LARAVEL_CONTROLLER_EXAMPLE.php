<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

/**
 * Receipt Upload Controller
 * 
 * IMPORTANT: This endpoint expects multipart/form-data (FormData), NOT application/json
 * 
 * Frontend must send:
 * - Content-Type: multipart/form-data (automatically set by Axios when using FormData)
 * - receipt_image: File object (not base64, not JSON)
 * - items: Array sent as FormData array notation (items[0][service_id], items[0][amount], etc.)
 * - Other fields as form data
 * 
 * Example Success Response (201):
 * {
 *   "success": true,
 *   "message": "Receipt uploaded successfully",
 *   "data": {
 *     "receipt_code": "RCP-1-1234",
 *     "child_id": 1,
 *     "date": "2026-01-19",
 *     "status": "pending",
 *     "receipt_image": "receipts/1705656865_abc123.jpg",
 *     "receipt_image_url": "/storage/receipts/1705656865_abc123.jpg",
 *     "items": [
 *       {"service_id": 1, "amount": 120.00},
 *       {"service_id": 2, "amount": 55.00}
 *     ]
 *   }
 * }
 * 
 * Example Validation Error Response (422):
 * {
 *   "success": false,
 *   "message": "Validation failed",
 *   "errors": {
 *     "receipt_image": ["The receipt image field is required."],
 *     "items": ["The items field must be an array."],
 *     "items.0.service_id": ["The items.0.service_id field is required."]
 *   }
 * }
 */
class ReceiptController extends Controller
{
    /**
     * Upload a receipt with image file
     * 
     * POST /api/receipt/upload
     * 
     * Expected Request:
     * - receipt_code: string (required)
     * - child_id: integer (required)
     * - date: string (required, format: YYYY-MM-DD)
     * - description: string (optional)
     * - status: string (optional, default: 'pending')
     * - items: JSON string (required, array of {service_id, amount})
     * - receipt_image: File (required, image file)
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function upload(Request $request)
    {
        try {
            // Validate the request
            // IMPORTANT: items comes as array from FormData (items[0][service_id], items[0][amount], etc.)
            // receipt_image must be a file (multipart/form-data), NOT base64 or JSON
            $validator = Validator::make($request->all(), [
                'receipt_code' => 'required|string|max:255',
                'child_id' => 'required|integer|exists:children,child_id',
                'date' => 'required|date|date_format:Y-m-d',
                'description' => 'nullable|string|max:1000',
                'status' => 'nullable|string|in:pending,approved,rejected',
                'items' => 'required|array|min:1', // Array from FormData
                'items.*.service_id' => 'required|integer|exists:services,id',
                'items.*.amount' => 'required|numeric|min:0',
                'receipt_image' => 'required|file|image|mimes:jpeg,jpg,png,webp|max:20480', // 20MB max (20480 KB)
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            // Safely handle file upload
            // IMPORTANT: $request->file() only works with multipart/form-data
            // If Content-Type is application/json, $request->file() will return null
            $receiptImage = $request->file('receipt_image');
            
            if (!$receiptImage || !$receiptImage->isValid()) {
                // Check if this is a Content-Type issue
                $contentType = $request->header('Content-Type', '');
                $isJsonRequest = str_contains($contentType, 'application/json');
                
                return response()->json([
                    'success' => false,
                    'message' => $isJsonRequest 
                        ? 'Invalid request format. File uploads require multipart/form-data, not application/json.'
                        : 'Invalid or missing receipt image file.',
                    'errors' => [
                        'receipt_image' => ['The receipt image file is required and must be a valid image file.']
                    ]
                ], 422);
            }

            // Get items array from FormData
            // FormData sends arrays as items[0][service_id], items[0][amount], etc.
            // Laravel automatically converts this to an array
            $items = $request->input('items', []);
            
            // Ensure items is an array
            if (!is_array($items)) {
                // Fallback: try to decode if it was sent as JSON string
                $items = json_decode($items, true);
                
                if (!is_array($items)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Invalid items format. Expected array.',
                        'errors' => [
                            'items' => ['Items must be a valid array.']
                        ]
                    ], 422);
                }
            }

            // Validate items structure (already validated by rules above, but double-check)
            foreach ($items as $index => $item) {
                if (!isset($item['service_id']) || !isset($item['amount'])) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Invalid item structure',
                        'errors' => [
                            'items' => ["Item at index {$index} must have service_id and amount."]
                        ]
                    ], 422);
                }
            }

            // Store the file in storage/app/public/receipts
            // Laravel will create the directory if it doesn't exist
            $fileName = time() . '_' . uniqid() . '.' . $receiptImage->getClientOriginalExtension();
            $filePath = $receiptImage->storeAs('receipts', $fileName, 'public');

            if (!$filePath) {
                Log::error('Failed to store receipt image', [
                    'child_id' => $request->input('child_id'),
                    'receipt_code' => $request->input('receipt_code')
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Failed to store receipt image. Please try again.',
                ], 500);
            }

            // Get the public URL for the stored file
            $imageUrl = Storage::url($filePath);
            // Or use: asset('storage/' . $filePath)

            // TODO: Save receipt data to database
            // Example:
            // $receipt = Receipt::create([
            //     'receipt_code' => $request->input('receipt_code'),
            //     'child_id' => $request->input('child_id'),
            //     'date' => $request->input('date'),
            //     'description' => $request->input('description'),
            //     'status' => $request->input('status', 'pending'),
            //     'total_amount' => array_sum(array_column($items, 'amount')),
            //     'receipt_image' => $filePath, // Store relative path
            //     'items' => json_encode($items),
            // ]);

            // Return success response
            return response()->json([
                'success' => true,
                'message' => 'Receipt uploaded successfully',
                'data' => [
                    'receipt_code' => $request->input('receipt_code'),
                    'child_id' => $request->input('child_id'),
                    'date' => $request->input('date'),
                    'status' => $request->input('status', 'pending'),
                    'receipt_image' => $filePath, // Relative path: receipts/filename.jpg
                    'receipt_image_url' => $imageUrl, // Full URL: /storage/receipts/filename.jpg
                    'items' => $items,
                ]
            ], 201);

        } catch (\Exception $e) {
            // Log the error for debugging
            Log::error('Receipt upload error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'request_data' => [
                    'has_file' => $request->hasFile('receipt_image'),
                    'file_valid' => $request->file('receipt_image')?->isValid(),
                    'content_type' => $request->header('Content-Type'),
                ]
            ]);

            return response()->json([
                'success' => false,
                'message' => 'An error occurred while uploading the receipt. Please try again.',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }

    /**
     * Get receipt details
     * 
     * POST /api/receipt/details
     * 
     * Expected Request Body:
     * {
     *   "receipt_id": 73
     * }
     * 
     * @param Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function details(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'receipt_id' => 'required|integer|exists:receipts,id',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $receiptId = $request->input('receipt_id');

            // TODO: Fetch receipt from database
            // Example:
            // $receipt = Receipt::with(['child', 'items'])->findOrFail($receiptId);
            
            // For now, return example structure
            return response()->json([
                'success' => true,
                'data' => [
                    'receipt_id' => $receiptId,
                    'receipt_code' => 'RCP-1-1234',
                    'child_id' => '1',
                    'child_name' => 'Example Child',
                    'total_amount' => '175.00',
                    'status' => 'pending',
                    'created_at' => now()->toISOString(),
                    'receipt_image' => 'receipts/example.jpg',
                    'items' => [
                        ['service_id' => 1, 'amount' => 120.00],
                        ['service_id' => 2, 'amount' => 55.00],
                    ]
                ]
            ], 200);

        } catch (\Exception $e) {
            Log::error('Receipt details error', [
                'message' => $e->getMessage(),
                'receipt_id' => $request->input('receipt_id')
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch receipt details.',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }
}
