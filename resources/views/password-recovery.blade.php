<!doctype html>
<html lang="en">
    <head>
        @include('site-favicon')
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="robots" content="noindex">
        <title>{{ $token ? 'Reset password' : 'Forgot password' }} · {{ config('app.name') }}</title>
        @vite(['resources/js/admin/admin.css','resources/js/validation/forms.ts'])
    </head>
    <body>
        <main class="login-layout">
            <section class="login-card">
                <h1>{{ $token ? 'Reset password' : 'Forgot password?' }}</h1>
                @if($message)
                    <p class="message {{ $status >= 400 ? 'error' : 'success' }}" role="{{ $status >= 400 ? 'alert' : 'status' }}">{{ $message }}</p>
                @endif
                @foreach($errors->all() as $error)
                    <p class="message error" role="alert">{{ $error }}</p>
                @endforeach
                @if($token || ! $message || $status >= 400)
                    <form novalidate method="post" action="{{ $token ? route('password.update', ['token' => $token], false) : route('password.request', [], false) }}">
                        @csrf
                        <fieldset>
                            <label>Operator email<input type="email" name="email" autocomplete="username" maxlength="254" data-required="true" value="{{ $email }}"></label>
                            @if($token)
                                <label>New password<input type="password" name="password" data-rule="reset-password" autocomplete="new-password" minlength="{{ $minLength }}" maxlength="{{ $maxLength }}" data-required="true"></label>
                                <label>Confirm new password<input type="password" name="password_confirmation" autocomplete="new-password" minlength="{{ $minLength }}" maxlength="{{ $maxLength }}" data-required="true"></label>
                            @endif
                            <button class="primary" type="submit">{{ $token ? 'Set new password' : 'Request reset link' }}</button>
                        </fieldset>
                    </form>
                @endif
                <p class="lead-state"><a href="{{ route('login', [], false) }}">Back to sign in</a></p>
                @if($token && $status === 422)<p><a href="{{ route('password.request', [], false) }}">Request a new reset link</a></p>@endif
            </section>
        </main>
    </body>
</html>
