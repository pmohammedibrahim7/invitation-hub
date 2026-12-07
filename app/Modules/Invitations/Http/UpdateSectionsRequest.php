<?php

namespace App\Modules\Invitations\Http;

use App\Modules\Invitations\Domain\SectionCatalog;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class UpdateSectionsRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        abort_if(strlen($this->getContent()) > 262144, 413, 'Invitation sections exceed the 256 KiB request limit.');
    }

    public function withValidator($validator):void { $validator->after(function($validator){if($validator->errors()->isNotEmpty())return;$record=\App\Modules\Invitations\Infrastructure\Invitation::findOrFail($this->route('invitation'));\App\Modules\Invitations\Domain\EventDateValidation::check(array_replace($record->content,['sections'=>$this->input('sections')]),$record->content,$validator,'');}); }

    public function rules(SectionCatalog $catalog): array
    {
        return ['revision' => ['required', 'integer', 'min:1', 'max:2147483646'], ...self::sectionRules($catalog, $this->input('sections'))];
    }

    public static function sectionRules(SectionCatalog $catalog, mixed $sections, string $prefix = 'sections'): array
    {
        $definitions = $catalog->definitions();
        $rules = [
            'sections' => ['present', 'array', 'list','max:100'],
            'sections.*' => ['required', 'array:id,type,version,payload,enabled,show_name'],
            'sections.*.show_name' => ['sometimes', 'boolean'],
            'sections.*.enabled' => ['sometimes', 'boolean'],
            'sections.*.id' => ['required', 'string', 'uuid:4', 'distinct:ignore_case'],
            'sections.*.type' => ['required', 'string', Rule::in(array_keys($definitions))],
            'sections.*.version' => ['required', 'integer', Rule::in([1])],
            'sections.*.payload' => ['present', 'array'],
        ];

        if (! is_array($sections) || ! array_is_list($sections)) {
            return self::prefixRules($rules, $prefix);
        }

        foreach ($sections as $index => $section) {
            $type = is_array($section) ? ($section['type'] ?? null) : null;
            if (! is_string($type) || ! isset($definitions[$type])) {
                continue;
            }
            $path = "sections.{$index}.payload";
            $fields = $definitions[$type]['fields'];
            if ($fields === []) {
                $rules[$path] = ['present', 'array', 'size:0'];

                continue;
            }
            $rules[$path] = ['present', 'array:'.implode(',', array_column($fields, 'name'))];
            foreach ($fields as $field) {
                $name = $path.'.'.$field['name'];
                $required = $field['required'] && ($section['enabled'] ?? true) !== false ? 'required' : 'nullable';
                $rules[$name] = match ($field['kind']) {
                    'date' => [$required, 'date_format:Y-m-d', 'after_or_equal:1900-01-01', 'before_or_equal:9999-12-31'],
                    'time' => [$required, 'date_format:H:i'],
                    'url' => [$required, 'url:https', ($field['name'] === 'map_url' ? new \App\Rules\GoogleMapsUrl : new \App\Rules\PublicHttpsUrl), 'max:'.$field['max']],
                    'list' => [$required, 'array', 'list','max:200'],
                    default => [$required, 'string', 'max:'.$field['max']],
                };
                if ($field['kind'] === 'list') {
                    $rules[$name.'.*'] = ['required', 'string', 'max:'.$field['max']];
                }
            }
            if (($section['enabled'] ?? true) !== false && in_array($type, ['bismillah', 'dua_1', 'dua_2'], true)) {
                $rules[$path.'.arabic'][] = 'required_without:'.$path.'.meaning';
            }
        }

        return self::prefixRules($rules, $prefix);
    }
    private static function prefixRules(array $rules, string $prefix): array
    {
        if ($prefix === 'sections') return $rules;
        $result = [];
        foreach ($rules as $key => $values) {
            $result[$prefix.substr($key, 8)] = array_map(fn ($value) => is_string($value) ? str_replace('required_without:sections.', 'required_without:'.$prefix.'.', $value) : $value, $values);
        }
        return $result;
    }
}
