<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\ContactFile;
use App\Models\PatientAccessLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Secure private storage and retrieval of medical/contact files.
 * Files are stored on the private local disk with server-generated names and
 * an explicit MIME whitelist; every access is scoped and audit logged.
 */
final class ContactFileController extends Controller
{
    /** @var array<string, string> */
    private const ALLOWED_MIMES = [
        'application/pdf' => 'pdf',
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public function index(Request $request, Contact $contact): JsonResponse
    {
        $this->authorize('view', $contact);

        $files = ContactFile::where('contact_id', $contact->id)
            ->with('user:id,name')
            ->latest('id')
            ->get();

        return response()->json(['data' => $files]);
    }

    public function store(Request $request, Contact $contact): JsonResponse
    {
        $this->authorize('update', $contact);

        $validated = $request->validate([
            'file' => ['required', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $upload = $validated['file'];
        $mime = (string) $upload->getMimeType();
        if (! isset(self::ALLOWED_MIMES[$mime])) {
            return response()->json([
                'success' => false,
                'message' => 'نوع فایل مجاز نیست. فقط PDF، JPG، PNG و WebP پذیرفته می‌شود.',
            ], 422);
        }

        $extension = self::ALLOWED_MIMES[$mime];
        $storedName = Str::uuid()->toString().'.'.$extension;
        $path = $upload->storeAs("contact-files/{$contact->id}", $storedName, 'local');

        if ($path === false) {
            return response()->json([
                'success' => false,
                'message' => 'ذخیره‌سازی فایل با خطا مواجه شد.',
            ], 500);
        }

        $displayName = Str::limit(basename((string) $upload->getClientOriginalName()), 120, '');

        $file = ContactFile::create([
            'contact_id' => $contact->id,
            'user_id' => $request->user()->id,
            'name' => $displayName !== '' ? $displayName : 'file.'.$extension,
            'path' => $path,
            'mime_type' => $mime,
            'size' => (int) $upload->getSize(),
            'created_at' => now(),
        ]);

        PatientAccessLog::record($contact->id, 'file_upload', $request, 'contact_file', $file->id);

        return response()->json([
            'success' => true,
            'message' => 'فایل با موفقیت بارگذاری شد.',
            'file' => $file,
        ], 201);
    }

    public function download(Request $request, Contact $contact, ContactFile $file): StreamedResponse|JsonResponse
    {
        $this->authorize('view', $contact);
        abort_unless((int) $file->contact_id === (int) $contact->id, 404);

        $disk = Storage::disk('local');
        if (! $disk->exists($file->path)) {
            return response()->json(['message' => 'فایل یافت نشد.'], 404);
        }

        $mime = isset(self::ALLOWED_MIMES[$file->mime_type]) ? $file->mime_type : 'application/octet-stream';
        $extension = self::ALLOWED_MIMES[$file->mime_type] ?? 'bin';
        $safeName = 'contact-'.$contact->id.'-file-'.$file->id.'.'.$extension;

        PatientAccessLog::record($contact->id, 'file_download', $request, 'contact_file', $file->id);

        return response()->streamDownload(function () use ($disk, $file): void {
            $stream = $disk->readStream($file->path);
            if (is_resource($stream)) {
                fpassthru($stream);
                fclose($stream);
            }
        }, $safeName, [
            'Content-Type' => $mime,
            'X-Content-Type-Options' => 'nosniff',
            'Content-Disposition' => 'attachment; filename="'.$safeName.'"',
        ]);
    }

    public function destroy(Request $request, Contact $contact, ContactFile $file): JsonResponse
    {
        $this->authorize('update', $contact);
        abort_unless((int) $file->contact_id === (int) $contact->id, 404);

        Storage::disk('local')->delete($file->path);
        $fileId = $file->id;
        $file->delete();

        PatientAccessLog::record($contact->id, 'file_delete', $request, 'contact_file', $fileId);

        return response()->json([
            'success' => true,
            'message' => 'فایل حذف شد.',
        ]);
    }
}
