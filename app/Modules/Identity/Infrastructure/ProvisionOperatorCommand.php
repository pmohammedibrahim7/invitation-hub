<?php

namespace App\Modules\Identity\Infrastructure;

use App\Modules\Identity\Application\OperatorDetails;
use App\Modules\Identity\Application\OperatorPassword;
use App\Modules\Identity\Application\ProvisionOperator;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use LogicException;

final class ProvisionOperatorCommand extends Command
{
    protected $signature = 'identity:provision-operator';

    protected $description = 'Provision the initial operator using a hidden password prompt';

    public function handle(ProvisionOperator $provision): int
    {
        if (! $this->input->isInteractive()) {
            $this->error('Run this command in an interactive terminal.');

            return self::FAILURE;
        }

        $input = Validator::make([
            'name' => trim((string) $this->ask('Operator name')),
            'email' => Str::lower(trim((string) $this->ask('Operator email'))),
            'password' => $this->secret('Password ('.OperatorPassword::REQUIREMENTS.')', false),
            'password_confirmation' => $this->secret('Confirm password', false),
        ], [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:254'],
            'password' => OperatorPassword::rules(),
        ], ['password.regex' => 'Use '.OperatorPassword::REQUIREMENTS.'.']);

        if ($input->fails()) {
            foreach ($input->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        $details = $input->validated();

        try {
            $provision->handle(new OperatorDetails($details['name'], $details['email'], $details['password']));
        } catch (LogicException $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        }

        $this->info('Operator provisioned. Enroll in two-factor authentication before accessing administration.');

        return self::SUCCESS;
    }
}
