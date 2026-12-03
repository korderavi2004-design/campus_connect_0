import { useEffect, useState, type FormEvent } from 'react';

interface SignInViewProps {
  onRequestOtp: (mobile: string) => Promise<{
    mobileMasked: string;
    expiresInSeconds: number;
    resendCooldownSeconds: number;
    devMockOtp?: string;
  }>;
  onVerifyOtp: (mobile: string, otp: string, role: 'student' | 'owner') => Promise<void>;
  onSwitchPersona: (persona: 'student-l2' | 'owner' | 'admin') => Promise<void>;
}

export function SignInView({
  onRequestOtp,
  onVerifyOtp,
  onSwitchPersona,
}: SignInViewProps) {
  const [role, setRole] = useState<'student' | 'owner'>('student');
  const [mobile, setMobile] = useState('9876544812');
  const [otp, setOtp] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [mockOtpHint, setMockOtpHint] = useState<string | null>(null);
  const [expirySec, setExpirySec] = useState(282);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!otpRequested) return;
    const t = setInterval(() => {
      setExpirySec((v) => Math.max(0, v - 1));
      setResendCooldown((v) => Math.max(0, v - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [otpRequested]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  async function handleSendOtp() {
    setErrorMsg(null);
    setBusy(true);
    try {
      const res = await onRequestOtp(mobile);
      setOtpRequested(true);
      setExpirySec(res.expiresInSeconds);
      setResendCooldown(res.resendCooldownSeconds);
      if (res.devMockOtp) {
        setMockOtpHint(res.devMockOtp);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!otpRequested) {
      await handleSendOtp();
      return;
    }
    setBusy(true);
    try {
      await onVerifyOtp(mobile, otp, role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-light-surface flex flex-col justify-center items-center px-page-margin py-section">
      <main className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm text-light-primary">
            <span
              className="material-symbols-outlined text-headline-lg material-symbols-filled"
              aria-hidden="true"
            >
              school
            </span>
            <span className="font-headline text-headline-md text-light-on-surface">
              Campus Connect
            </span>
          </div>
          <h1 className="font-display text-display-lg-mobile text-light-on-surface text-balance">
            Connect before you arrive
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            {role === 'owner'
              ? 'Property owner sign in using your registered mobile number and 6-digit OTP.'
              : 'Sign in or create your account with your mobile number. One account per mobile number.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="mobile-input" className="font-label text-label-md text-light-on-surface">
              Mobile number
            </label>
            <div className="flex items-center gap-gutter-sm">
              <span className="px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md text-light-on-surface">
                +91
              </span>
              <input
                id="mobile-input"
                type="tel"
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value);
                  setOtpRequested(false);
                  setMockOtpHint(null);
                }}
                className="flex-1 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
              />
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="otp-input" className="font-label text-label-md text-light-on-surface">
                6-digit OTP
              </label>
              <span className="font-label text-label-sm text-light-secondary tabular-nums">
                {otpRequested ? `Expires in ${formatTimer(expirySec)}` : 'Expires in 05:00'}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <input
                id="otp-input"
                type="text"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                className="flex-1 rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface tracking-widest focus:border-light-primary focus:ring-light-primary"
              />
              <button
                type="button"
                disabled={busy || (otpRequested && resendCooldown > 0)}
                onClick={handleSendOtp}
                className="px-3.5 py-2.5 rounded-md border border-light-outline-variant bg-light-surface-container-low font-label text-label-md text-light-on-surface whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {!otpRequested
                  ? 'Send OTP'
                  : resendCooldown > 0
                    ? `${resendCooldown}s`
                    : 'Resend'}
              </button>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Locks after 5 incorrect attempts · Resend available in 30s (max 5/hour).
            </p>
            {mockOtpHint && (
              <p className="font-body text-body-sm text-light-on-surface bg-light-surface-container-low rounded-md p-gutter-sm">
                Development mock OTP: <span className="font-mono font-semibold text-light-primary">{mockOtpHint}</span>
              </p>
            )}
          </div>

          {errorMsg && (
            <p className="font-body text-body-sm text-light-error bg-light-error-container text-light-on-error-container rounded-md p-gutter-sm">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-60"
          >
            <span>
              {busy
                ? 'Please wait...'
                : otpRequested
                  ? 'Verify & continue'
                  : 'Request OTP & continue'}
            </span>
          </button>
        </form>

        <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            {role === 'owner' ? 'Signing in as student?' : 'Are you a hostel or PG owner?'}
          </span>
          <button
            type="button"
            onClick={() => {
              const nextRole = role === 'owner' ? 'student' : 'owner';
              setRole(nextRole);
              setMobile(nextRole === 'owner' ? '9811122233' : '9876544812');
              setOtpRequested(false);
              setOtp('');
              setMockOtpHint(null);
            }}
            className="font-label text-label-md text-light-primary hover:underline whitespace-nowrap cursor-pointer"
          >
            {role === 'owner' ? 'Student sign in' : 'Owner sign in'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm text-label-sm font-label text-light-on-surface-variant">
          <button
            type="button"
            onClick={() => onSwitchPersona('student-l2')}
            className="hover:text-light-primary hover:underline cursor-pointer"
          >
            Quick Student Demo
          </button>
          <button
            type="button"
            onClick={() => onSwitchPersona('owner')}
            className="hover:text-light-primary hover:underline cursor-pointer"
          >
            Quick Owner Demo
          </button>
          <button
            type="button"
            onClick={() => onSwitchPersona('admin')}
            className="hover:text-light-primary hover:underline cursor-pointer"
          >
            Admin Console
          </button>
        </div>
      </main>
    </div>
  );
}
