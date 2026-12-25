<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex,nofollow"><title>Guest responses · {{ config('app.name') }}</title>
    @include('site-favicon')
    @vite(['resources/js/admin/admin.css','resources/js/validation/forms.ts'])
</head>
<body><main class="login-layout"><section class="login-card">
    <h1>Guest responses</h1>
    @if(session('rsvp_notice'))<p role="status">{{ session('rsvp_notice') }}</p>@endif
    @if($responses)
        <h2>{{ $couple }}</h2>
        @forelse($responses as $reply)
            <article><h3>{{ $reply->guest_name }}</h3>
                <p>{{ $reply->attending ? 'Attending · '. $reply->guest_count .' guest(s)' : 'Unable to attend' }}</p>
                @if(filled($reply->message))<p>{{ $reply->message }}</p>@endif
            </article>
        @empty<p>No guests have responded yet.</p>@endforelse
        <nav aria-label="Response pages">
            @if($responses->previousPageUrl())<a href="{{ $responses->previousPageUrl() }}">Previous</a>@endif
            @if($responses->nextPageUrl())<a href="{{ $responses->nextPageUrl() }}">Next</a>@endif
        </nav>
        <form method="post" action="{{ route('customer.rsvp.logout',$publicId) }}">@csrf<button>Sign out</button></form>
    @else
        <p>Enter the customer email registered for this invitation. We’ll send you a private sign-in link.</p>
        <form method="post" novalidate action="{{ route('customer.rsvp',$publicId) }}">@csrf
            <label>Email address<input type="email" name="email" autocomplete="email" maxlength="254" data-required="true"></label>
            @error('email')<p role="alert">{{ $message }}</p>@enderror
            <button type="submit">Email my sign-in link</button>
        </form>
    @endif
</section></main></body></html>
