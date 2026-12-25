<?php

namespace App\Modules\Leads\Http;

use App\Modules\Leads\Domain\LeadStatus;
use App\Modules\Leads\Domain\PaymentStatus;
use App\Modules\Leads\Infrastructure\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

final class LeadController
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::enum(LeadStatus::class)],
            'payment_status' => ['nullable', Rule::enum(PaymentStatus::class)],
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000000'],
        ]);

        $page = Lead::query()
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->when($filters['payment_status'] ?? null, fn ($query, $status) => $query->where('payment_status', $status))
            ->orderByDesc('created_at')->orderByDesc('id')
            ->paginate(25, ['id', 'name', 'status', 'payment_status', 'source', 'wedding_date', 'created_at']);

        return $this->privateJson([
            'data' => $page->items(),
            'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total()],
        ]);
    }

    public function show(Request $request, int $lead): JsonResponse
    {
        $record = Lead::query()->findOrFail($lead);
        $invitations = $request->user()->hasPermission('invitations.view')
            ? $record->invitations()->latest()->orderByDesc('id')->get(['id', 'created_at', 'status', 'content'])->map(fn ($invitation) => [
                'id' => $invitation->id,
                'reference' => $invitation->reference,
                'status' => $invitation->status,
                'bride' => $invitation->content['bride'],
                'groom' => $invitation->content['groom'],
            ])
            : [];
        return $this->privateJson(['data' => $record->toArray() + ['invitations' => $invitations]]);
    }

    public function store(LeadRequest $request): JsonResponse
    {
        return $this->privateJson(['data' => Lead::query()->create($request->validated())], 201);
    }

    public function inquire(LeadRequest $request): Response
    {
        $flow = $request->route('flow');
        $key = 'callback_flows.'.$flow;
        if ($flow && $request->session()->has($key)) {
            return $this->privateJson(['message' => 'Callback requested.']);
        }

        $lead = Lead::query()->create($request->safe()->except('privacy_consent') + ['source' => 'website', 'privacy_notice_version'=>\App\Modules\Marketing\WebsiteSettings::noticeVersion(), 'privacy_consented_at'=>now()]);

        if ($flow) {
            $request->session()->put($key, ['id' => $lead->id, 'revision' => $lead->revision, 'expires' => now()->addHour()->timestamp]);
        }

        if ($request->routeIs('site.inquiry') && ! $request->expectsJson()) {
            return redirect()->route('site.contact', [], 303)->with('inquiry_received', true);
        }

        return $this->privateJson(['message' => 'Inquiry received.'], 201);
    }

    public function inquiryDetails(Request $request, string $flow): JsonResponse
    {
        $key = 'callback_flows.'.$flow;
        $grant = $request->session()->get($key);
        abort_unless($grant && $grant['expires'] > time(), 404, 'Your callback request was saved. The time to add details has ended.');

        $data = $request->validate([
            'wedding_date' => ['sometimes','nullable','date_format:Y-m-d','after_or_equal:'.now('Asia/Kolkata')->toDateString(),'before_or_equal:9999-12-31'],
            'email' => ['sometimes','nullable','email','max:254'],
            'whatsapp' => ['sometimes','nullable','string','max:24','regex:/\A\+?[0-9][0-9 .()-]*[0-9]\z/'],
            'interested_template' => ['sometimes','nullable','string','max:160'],
            'message' => ['sometimes','nullable','string','max:4000'],
        ]);
        $data = array_filter($data, fn ($value) => $value !== null);
        if ($data) {
            $updated = Lead::query()->whereKey($grant['id'])->where('revision', $grant['revision'])
                ->where('source','website')->where('status',LeadStatus::New->value)
                ->update($data + ['revision' => $grant['revision'] + 1]);
            abort_unless($updated, 409, 'Your callback request is already being handled. You can share further details when we contact you.');
            $request->session()->put($key.'.revision', $grant['revision'] + 1);
        }
        return $this->privateJson(['message'=>'Inquiry details received.']);
    }

    public function update(LeadRequest $request, int $lead): Response
    {
        $current = Lead::query()->findOrFail($lead);
        $revision = (int) $request->validated('revision');
        $fields = $request->safe()->except('revision');
        if (array_key_exists('source', $fields) && $fields['source'] !== 'other') {
            $fields['source_details'] = null;
        }
        $updated = Lead::query()->whereKey($current->id)->where('revision', $revision)
            ->where('status', '!=', LeadStatus::Converted->value)
            ->update($fields + ['revision' => $revision + 1]);

        abort_unless($updated === 1, 409, 'This lead changed or was converted. Reload it before editing.');

        return response()->noContent();
    }

    public function updatePayment(Request $request, int $lead): Response
    {
        $data = $request->validate([
            'payment_status' => ['required', Rule::enum(PaymentStatus::class)],
            'revision' => ['required', 'integer', 'min:1', 'max:2147483646'],
        ]);
        $current = Lead::query()->findOrFail($lead);
        $updated = Lead::query()->whereKey($current->id)->where('revision', $data['revision'])
            ->update(['payment_status' => $data['payment_status'], 'revision' => $data['revision'] + 1]);

        abort_unless($updated === 1, 409, 'This lead changed. Reload it before updating payment.');

        return response()->noContent();
    }

    public function destroy(Request $request, int $lead): Response
    {
        $current = Lead::query()->findOrFail($lead);
        $data = $request->validate(['revision' => ['required', 'integer', 'min:1', 'max:2147483647']]);
        $deleted = Lead::query()->whereKey($current->id)->where('revision', $data['revision'])
            ->where('status', '!=', LeadStatus::Converted->value)->delete();

        abort_unless($deleted === 1, 409, 'This lead changed or was converted. Reload it before deleting.');

        return response()->noContent();
    }

    public function counts(): JsonResponse
    {
        $counts = Lead::query()->selectRaw('status, COUNT(*) AS aggregate')->groupBy('status')->pluck('aggregate', 'status');

        return $this->privateJson(['data' => ['total' => (int) $counts->sum(), 'new' => (int) ($counts[LeadStatus::New->value] ?? 0)]]);
    }

    private function privateJson(array $payload, int $status = 200): JsonResponse
    {
        return response()->json($payload, $status)->header('Cache-Control', 'private, no-store');
    }
}
