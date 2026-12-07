<?php

namespace App\Modules\Identity\Http;

use App\Modules\Identity\Application\OperatorPassword;
use App\Modules\Identity\Infrastructure\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Validator;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

final class PasswordRecoveryController
{
    public function requestForm(): Response
    {
        return $this->form();
    }

    public function send(Request $request): Response
    {
        $data = $request->validate(['email' => ['required', 'string', 'email', 'max:254']]);
        $transport = config('mail.mailers.'.config('mail.default').'.transport');
        if (! $transport || in_array($transport, ['log', 'array'], true)) {
            return $this->form(message: 'Password reset email is unavailable. Configure an email delivery service and try again.', status: 503);
        }

        try {
            $email = Str::lower($data['email']);
            Cache::lock('password-recovery:'.hash('sha256', $email), 90)->get(
                fn () => Password::broker('users')->sendResetLink(['email' => $email, 'active' => true]),
            );
        } catch (TransportExceptionInterface) {
            // Keep the response identical for registered and unregistered addresses.
        }

        return $this->form(message: 'If this email matches an active operator account, a reset link has been requested.');
    }

    public function resetForm(Request $request, string $token): Response
    {
        return $this->form($token, $this->emailInput($request));
    }

    public function reset(Request $request, string $token): Response
    {
        $validator = Validator::make($request->only('email', 'password', 'password_confirmation'), [
            'email' => ['required', 'string', 'email', 'max:254'],
            'password' => OperatorPassword::rules(),
        ], ['password.regex' => 'Use '.OperatorPassword::REQUIREMENTS.'.']);

        if ($validator->fails()) {
            return $this->form($token, $this->emailInput($request), $validator->errors()->first(), 422);
        }

        $data = $validator->validated();
        $email = Str::lower($data['email']);
        $result = DB::transaction(function () use ($email, $token, $data): string {
            $operator = User::query()->where('email', $email)->where('active', true)->lockForUpdate()->first();
            if ($operator === null) {
                return Password::INVALID_TOKEN;
            }

            return Password::broker('users')->reset(
                ['email' => $email, 'active' => true, 'token' => $token, 'password' => $data['password']],
                function (User $user, #[\SensitiveParameter] string $password): void {
                    $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
                    event(new PasswordReset($user));
                },
            );
        });

        if ($result !== Password::PASSWORD_RESET) {
            return $this->form($token, $email, 'This reset link is invalid or expired. Request a new link.', 422);
        }

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return $this->form(message: 'Password updated. Sign in with your new password.');
    }

    private function form(?string $token = null, string $email = '', ?string $message = null, int $status = 200): Response
    {
        return response()->view('password-recovery', compact('token', 'email', 'message', 'status') + [
            'minLength' => OperatorPassword::MIN_LENGTH, 'maxLength' => OperatorPassword::MAX_LENGTH,
        ], $status)
            ->header('Cache-Control', 'private, no-store')->header('Referrer-Policy', 'no-referrer');
    }

    private function emailInput(Request $request): string
    {
        $email = $request->input('email');

        return is_string($email) ? Str::limit($email, 254, '') : '';
    }
}
