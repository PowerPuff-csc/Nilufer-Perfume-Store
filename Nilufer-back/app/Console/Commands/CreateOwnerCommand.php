<?php

namespace App\Console\Commands;

use App\Models\Role;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CreateOwnerCommand extends Command
{
    protected $signature = 'nilufer:create-owner {--name=} {--email=} {--password=}';

    protected $description = 'Interactively create the business owner account';

    public function handle(): int
    {
        $this->info('Create a NİLÜFER owner account.');
        $this->line('The owner role bypasses permission checks.');

        $name = $this->option('name') ?: $this->ask('Full name');
        $email = $this->option('email') ?: $this->ask('Email address');

        $validator = Validator::make(
            ['name' => $name, 'email' => $email],
            [
                'name' => ['required', 'string', 'max:255'],
                'email' => ['required', 'email', 'max:255'],
            ]
        );

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $password = $this->option('password') ?: $this->secret('Password (min 8 characters)');
        $confirm = $this->option('password') ?: $this->secret('Confirm password');

        if ($password !== $confirm) {
            $this->error('Passwords do not match.');

            return self::FAILURE;
        }

        if (strlen($password) < 8) {
            $this->error('Password must be at least 8 characters.');

            return self::FAILURE;
        }

        $ownerRole = Role::where('name', 'owner')->first();

        if (! $ownerRole) {
            $this->error('Owner role not found. Run database seeders first: php artisan db:seed');

            return self::FAILURE;
        }

        $user = User::query()->updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => Hash::make($password),
                'role_id' => $ownerRole->id,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        $this->info('Owner account saved: '.$user->email);

        return self::SUCCESS;
    }
}
