<?php

namespace App\Modules\Invitations\Http;

use App\Modules\Invitations\Infrastructure\Invitation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

final class CustomerResponsesController
{
    private function published(string $publicId): Invitation
    {
        $invitation = Invitation::where('public_id', $publicId)->where('status', 'published')->firstOrFail();
        abort_unless(filled($invitation->content['response_email'] ?? null) && ! $invitation->hasExpired() && $invitation->rsvpFormEnabled(), 404);
        return $invitation;
    }

    private function binding(Invitation $invitation): string
    {
        return hash('sha256', implode('|', [$invitation->public_id, $invitation->revision, strtolower($invitation->content['response_email'])]));
    }

    public function show(Request $request, string $publicId): Response
    {
        $invitation = $this->published($publicId);
        $grant = $request->session()->get("rsvp.$publicId");
        $verified = ($grant['expires'] ?? 0) > time() && ($grant['binding'] ?? null) === $this->binding($invitation);
        $responses = $verified ? $invitation->responses()->orderByDesc('id')->simplePaginate(25) : null;

        return response()->view('invitations.customer-responses', compact('responses', 'publicId') + [
            'couple' => $verified ? $invitation->content['groom'].' & '.$invitation->content['bride'] : null,
        ])->header('Cache-Control', 'private, no-store')->header('X-Robots-Tag', 'noindex')->header('Referrer-Policy', 'no-referrer');
    }

    public function send(Request $request, string $publicId): Response
    {
        $invitation = $this->published($publicId);
        $email = $request->validate(['email' => ['required', 'string', 'email', 'max:254']])['email'];
        $transport = config('mail.mailers.'.config('mail.default').'.transport');
        abort_if(! $transport || in_array($transport, ['log','array'], true) && ! app()->runningUnitTests(), 503, 'Email delivery is unavailable.');

        $recipient = $invitation->content['response_email'];
        if (strcasecmp($email, $recipient) === 0 && Cache::add('rsvp-mail:'.$publicId, true, 60)) {
            $token = bin2hex(random_bytes(32));
            $key = 'rsvp-token:'.hash('sha256', $token);
            Cache::put($key, $this->binding($invitation), now()->addMinutes(15));
            $url = rtrim(config('app.url'), '/').route('customer.rsvp.verify', [$publicId, $token], false);
            try {
                Mail::raw("Open your private guest response list:\n\n".$url."\n\nThis link works once and expires in 15 minutes. Keep it private.", fn ($message) => $message->to($recipient)->subject('Your invitation RSVP responses'));
            } catch (TransportExceptionInterface) {
                Cache::forget($key);
                Cache::forget('rsvp-mail:'.$publicId);
                report(new \RuntimeException('Customer RSVP email delivery failed.'));
            }
        }
        return redirect()->route('customer.rsvp', $publicId)->with('rsvp_notice', 'If the email matches this invitation, check your inbox for a sign-in link.');
    }

    public function verify(Request $request, string $publicId, string $token): Response
    {
        $invitation = $this->published($publicId);
        $key = 'rsvp-token:'.hash('sha256', $token);
        $binding = $this->binding($invitation);
        $accepted = Cache::lock($key.':lock', 10)->get(function () use ($key, $binding) {
            if (Cache::get($key) !== $binding) {
                return false;
            }
            Cache::forget($key);
            return true;
        });
        if ($accepted) {
            $request->session()->regenerate();
            $request->session()->put("rsvp.$publicId", ['binding' => $binding, 'expires' => time() + 3600]);
        }
        return redirect()->route('customer.rsvp', $publicId)->with('rsvp_notice', $accepted ? null : 'This link has expired or was already used. Request a new one.')
            ->header('Cache-Control', 'private, no-store')->header('Referrer-Policy', 'no-referrer');
    }

    public function logout(Request $request, string $publicId): Response
    {
        $request->session()->forget("rsvp.$publicId");
        return redirect()->route('customer.rsvp', $publicId);
    }
}
