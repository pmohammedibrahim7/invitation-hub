<?php

namespace App\Modules\Identity\Infrastructure;

use App\Modules\Identity\Application\OperatorPassword;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

final class ResetOperatorPasswordCommand extends Command
{
    protected $signature = 'identity:reset-operator-password';

    protected $description = 'Recover the local operator password using a hidden prompt';

    public function handle(): int
    {
        if (! app()->environment('local') || ! $this->input->isInteractive()) {
            $this->error('Run this command in an interactive terminal with APP_ENV=local.');

            return self::FAILURE;
        }

        $operators = User::query()->where('active', true)->limit(2)->get();
        if ($operators->count() !== 1 || ! $operators->first()->hasPermission('admin.access')) {
            $this->error('Expected exactly one active operator account.');

            return self::FAILURE;
        }

        $operator = $operators->first();
        $this->line('Operator email: '.$operator->email);
        $data = Validator::make([
            'password' => $this->secret('New password ('.OperatorPassword::REQUIREMENTS.')', false),
            'password_confirmation' => $this->secret('Confirm new password', false),
        ], ['password' => OperatorPassword::rules()], [
            'password.regex' => 'Use '.OperatorPassword::REQUIREMENTS.'.',
        ]);

        if ($data->fails()) {
            $this->error($data->errors()->first());

            return self::FAILURE;
        }

        DB::transaction(function () use ($operator, $data): void {
            $user = User::query()->lockForUpdate()->findOrFail($operator->id);
            $user->forceFill(['password' => $data->validated()['password'], 'remember_token' => Str::random(60)])->save();
            Password::broker('users')->deleteToken($user);
            event(new PasswordReset($user));
        });

        $this->info('Password updated. Sign in with the new password.');
        $this->line(rtrim(config('app.url'), '/').route('login', [], false).'#email='.rawurlencode($operator->email));

        return self::SUCCESS;
    }
}
