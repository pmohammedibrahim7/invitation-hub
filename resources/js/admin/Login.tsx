import { adminPath } from './adminPath';
import AdminBrand from './AdminBrand';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, errorMessage, read, write } from './api';

type Step = 'credentials' | 'confirm-password' | 'enroll' | 'enrolled' | 'challenge';

function signInEmail(): string | null {
    return new URLSearchParams(location.hash.slice(1)).get('email')?.slice(0, 254) ?? null;
}

const localOperatorEmail = document.getElementById('root')?.dataset.operatorEmail;

export default function Login() {
    const [step, setStep] = useState<Step>('credentials');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [recovery, setRecovery] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState(() => localOperatorEmail ?? signInEmail() ?? '');
    const [setup, setSetup] = useState({ uri: '', secret: '', codes: [] as string[] });

    useEffect(() => {
        function updateEmail() {
            const prefill = signInEmail();
            if (!localOperatorEmail && prefill !== null) setEmail(prefill);
        }

        window.addEventListener('hashchange', updateEmail);
        return () => window.removeEventListener('hashchange', updateEmail);
    }, []);

    async function run(action: () => Promise<void>) {
        setBusy(true);
        setError('');
        try {
            await action();
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    function restart() {
        void run(async () => {
            try {
                await write(adminPath('/logout'), 'POST');
            } catch (failure) {
                if (!(failure instanceof ApiError && failure.status === 401)) throw failure;
            }
            location.replace(adminPath('/login'));
        });
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget));
        void run(async () => {
            switch (step) {
                case 'credentials': {
                    const result = await write<{ two_factor: boolean }>(adminPath('/login'), 'POST', {
                        ...values, email: localOperatorEmail ?? values.email,
                    });
                    setStep(result.two_factor ? 'challenge' : 'confirm-password');
                    break;
                }
                case 'confirm-password': {
                    await write(adminPath('/user/confirm-password'), 'POST', values);
                    await write(adminPath('/user/two-factor-authentication'), 'POST');
                    const [qr, manual, codes] = await Promise.all([
                        read<{ svg: string }>(adminPath('/user/two-factor-qr-code')),
                        read<{ secretKey: string }>(adminPath('/user/two-factor-secret-key')),
                        read<string[]>(adminPath('/user/two-factor-recovery-codes')),
                    ]);
                    setSetup({ uri: `data:image/svg+xml,${encodeURIComponent(qr.svg)}`, secret: manual.secretKey, codes });
                    setStep('enroll');
                    break;
                }
                case 'enroll':
                    await write(adminPath('/user/confirmed-two-factor-authentication'), 'POST', values);
                    setSetup({ uri: '', secret: '', codes: [] });
                    setStep('enrolled');
                    break;
                case 'enrolled':
                    await write(adminPath('/logout'), 'POST');
                    setStep('credentials');
                    break;
                case 'challenge':
                    await write(adminPath('/two-factor-challenge'), 'POST', values);
                    location.assign(adminPath());
                    break;
            }
        });
    }

    const content: Record<Step, { title: string; button: string; fields: ReactNode }> = {
        credentials: {
            title: 'Sign in',
            button: 'Continue',
            fields: <>
                <label>Email address<input type="email" name="email" maxLength={254} autoComplete="username" value={email} readOnly={Boolean(localOperatorEmail)}
                    onChange={event => setEmail(event.target.value)} data-required="true" /></label>
                <label>Password<input type={showPassword ? 'text' : 'password'} name="password" maxLength={72} autoComplete="current-password" data-required="true" /></label>
                <label className="check"><input type="checkbox" checked={showPassword} onChange={event => setShowPassword(event.target.checked)} /> Show password</label>
            </>,
        },
        'confirm-password': {
            title: 'Set up two-factor authentication',
            button: 'Confirm password',
            fields: <label>Confirm your password<input type="password" name="password" maxLength={72} autoComplete="current-password" data-required="true" /></label>,
        },
        enroll: {
            title: 'Connect your authenticator',
            button: 'Verify and finish setup',
            fields: <>
                <p className="muted">Scan this code in your authenticator app, or enter the setup key manually.</p>
                <img className="qr" src={setup.uri} width="192" height="192" alt="Authenticator setup QR code" />
                <code className="setup-key">{setup.secret}</code>
                <details>
                    <summary>View and save recovery codes</summary>
                    <p className="muted">Store these codes offline so you can sign in if you lose your authenticator.</p>
                    <pre className="recovery-codes">{setup.codes.join('\n')}</pre>
                </details>
                <label>Authenticator code<input name="code" data-rule="auth-code" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" data-required="true" /></label>
            </>,
        },
        enrolled: {
            title: 'Authenticator connected',
            button: 'Return to sign in',
            fields: <p className="muted">Sign in again with your password and authenticator to open administration.</p>,
        },
        challenge: {
            title: 'Verify your sign-in',
            button: 'Verify',
            fields: recovery
                ? <label>Recovery code<input name="recovery_code" autoComplete="off" spellCheck={false} data-required="true" /></label>
                : <label>Authenticator code<input name="code" data-rule="auth-code" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" data-required="true" /></label>,
        },
    };

    return <main className="login-layout">
        <aside className="login-story"><span className="login-story-label">STUDIO ACCESS</span><div><span className="login-story-ornament">✳</span><h2>Where beautiful<br/>beginnings<br/><em>come to life.</em></h2><p>Your designs. Their stories.<br/>A little studio for unforgettable celebrations.</p></div><span className="login-story-footer">THOUGHTFULLY MADE. PERSONALLY MANAGED.</span></aside>
        <div className="login-card">
            <div className="brand"><AdminBrand mark="IH"/></div>
            <h1>{content[step].title}</h1>
            <form noValidate key={step} onSubmit={submit}>
                <fieldset disabled={busy}>
                    {content[step].fields}
                    {error && <p className="message error" role="alert">{error}</p>}
                    <button className="primary" type="submit">{busy ? 'Please wait…' : content[step].button}</button>
                </fieldset>
            </form>
            {step === 'credentials' && <p className="lead-state"><a href={adminPath('/forgot-password')}>Forgot password?</a></p>}
            {step === 'challenge' && <button type="button" className="link-button" disabled={busy} onClick={() => setRecovery(!recovery)}>
                {recovery ? 'Use an authenticator code' : 'Use a recovery code'}
            </button>}
            {(error || step !== 'credentials') && <button type="button" className="link-button restart" disabled={busy} onClick={restart}>
                Restart sign-in
            </button>}
        </div>
    </main>;
}
