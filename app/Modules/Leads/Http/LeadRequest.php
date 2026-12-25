<?php

namespace App\Modules\Leads\Http;

use App\Modules\Leads\Domain\LeadStatus;
use App\Modules\Leads\Domain\PaymentStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class LeadRequest extends FormRequest
{
    protected function getRedirectUrl(): string
    {
        return $this->routeIs('site.inquiry') ? route('site.contact') : parent::getRedirectUrl();
    }

    public function rules(): array
    {
        $phone = ['nullable', 'string', 'max:24', 'regex:/\A\+?[0-9][0-9 .()-]*[0-9]\z/'];
        $rules = [
            'card_design_id' => ['prohibits:template_id', 'nullable', 'integer', Rule::exists('card_designs','id'), function ($attribute, $value, $fail) {
                $publicInquiry = ! $this->routeIs('admin.leads.store', 'admin.leads.update');
                if (($publicInquiry && ! \App\Modules\Cards\CardAvailability::enabled())
                    || ! \App\Modules\Cards\CardDesign::available()->whereKey($value)->exists()) {
                    $fail('Choose an available card design.');
                }
            }],
            'name' => ['required', 'string', 'max:160'],
            'mobile' => ['required_without_all:whatsapp,email', ...$phone],
            'whatsapp' => $phone,
            'email' => ['nullable', 'string', 'email', 'max:254'],
            'wedding_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:'.($this->routeIs('admin.leads.update')&&$this->input('wedding_date')===\App\Modules\Leads\Infrastructure\Lead::find($this->route('lead'))?->wedding_date?->format('Y-m-d')?'1900-01-01':now('Asia/Kolkata')->toDateString()), 'before_or_equal:9999-12-31'],
            'interested_template' => ['nullable', 'string', 'max:160'],
            'template_id' => ['nullable', 'integer', 'min:1', 'max:999999999999999999',
                $this->routeIs('admin.leads.update')
                    ? Rule::exists('templates', 'id')
                    : Rule::exists('templates', 'id')->where('active', true)],
            'message' => ['nullable', 'string', 'max:4000'],
        ];

        if ($this->routeIs('inquiries.contact')) {
            $rules['mobile'] = ['required', ...$phone, 'regex:/^(?=(?:\D*\d){7,15}\D*$).+$/'];
        }

        if ($this->routeIs('admin.leads.store', 'admin.leads.update')) {
            $rules['payment_status'] = ['sometimes', 'required', Rule::enum(PaymentStatus::class)];
            $rules['source'] = ['sometimes', 'nullable', Rule::in(['website', 'whatsapp', 'instagram', 'friends_relatives', 'other'])];
            $rules['source_details'] = ['exclude_unless:source,other', 'required_if:source,other', 'string', 'max:160'];
            $rules['status'] = ['required', Rule::in([
                LeadStatus::New->value, LeadStatus::Contacted->value, LeadStatus::Closed->value,
            ])];
        }

        if ($this->routeIs('admin.leads.update')) {
            $rules['revision'] = ['required', 'integer', 'min:1', 'max:2147483646'];
            foreach (['mobile', 'whatsapp', 'email', 'wedding_date', 'interested_template', 'message'] as $field) {
                $rules[$field][] = 'present';
            }
        }

        if (!$this->is('api/v1/admin/*')) $rules['privacy_consent'] = ['required','accepted'];
        if(!$this->is('api/v1/admin/*'))$rules['template_id'][]=function(string $attribute,mixed $value,\Closure $fail): void {
            if($value!==null&&!\App\Modules\Catalog\Infrastructure\Template::query()->availableForCatalog()->whereKey($value)->exists())$fail('Choose an available template.');
        };
        return $rules;
    }
}
