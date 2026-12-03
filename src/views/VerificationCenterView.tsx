import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { TrustLevel, VerificationDocument } from '../types';

interface VerificationCenterViewProps {
  trustLevel: TrustLevel;
  phoneMasked: string;
  l2ApprovedDate: string | null;
  collegeEmail: string | null;
  documents: VerificationDocument[];
  onRequestEmailOtp: (email: string) => Promise<{ devMockOtp?: string }>;
  onVerifyEmailOtp: (email: string, otp: string) => Promise<void>;
  onUploadDocument: (file: File, docType: 'admission' | 'gov_id', govIdNumber?: string) => Promise<void>;
}

export function VerificationCenterView({
  trustLevel,
  phoneMasked,
  l2ApprovedDate,
  collegeEmail,
  documents,
  onRequestEmailOtp,
  onVerifyEmailOtp,
  onUploadDocument,
}: VerificationCenterViewProps) {
  const [emailInput, setEmailInput] = useState(collegeEmail || 'aarav.mehta@mitwpu.edu.in');
  const [otpStep, setOtpStep] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [mockOtpHint, setMockOtpHint] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [expirySec, setExpirySec] = useState(0);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailBusy, setEmailBusy] = useState(false);

  const [docType, setDocType] = useState<'admission' | 'gov_id'>('admission');
  const [govIdNumber, setGovIdNumber] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (resendCooldown <= 0 && expirySec <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((v) => Math.max(0, v - 1));
      setExpirySec((v) => Math.max(0, v - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown, expirySec]);

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setEmailError(null);
    setEmailBusy(true);
    try {
      const res = await onRequestEmailOtp(emailInput);
      setOtpStep(true);
      setResendCooldown(30);
      setExpirySec(300);
      if (res.devMockOtp) {
        setMockOtpHint(res.devMockOtp);
      }
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setEmailError(null);
    setEmailBusy(true);
    try {
      await onVerifyEmailOtp(emailInput, otpInput);
      setOtpStep(false);
      setMockOtpHint(null);
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadSuccess(null);

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['jpg', 'jpeg', 'png', 'pdf'].includes(ext)) {
      setUploadError('Only JPG, PNG, and PDF files are accepted.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File exceeds the 5 MB size limit.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      await onUploadDocument(file, docType, docType === 'gov_id' ? govIdNumber : undefined);
      setUploadSuccess(`${file.name} uploaded to private encrypted storage.`);
      setGovIdNumber('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <section className="flex flex-col gap-gutter-xs">
        <h1 className="font-display text-display-lg text-light-on-surface text-balance">
          Verification center
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
          Your verification documents are stored privately and never exposed to other students. Higher trust levels unlock roommate matching and verified badges.
        </p>
      </section>

      {/* 3-Tier Trust Level Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {/* Level 1 */}
        <article
          className={`h-full bg-light-surface-container-lowest rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md ${
            trustLevel === 'L1'
              ? 'border-2 border-light-secondary'
              : 'border border-light-outline-variant'
          }`}
        >
          <div className="flex flex-col gap-gutter-sm">
            <span
              role="status"
              className={`self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${
                trustLevel === 'L1'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'bg-success-container text-on-success-container'
              }`}
            >
              <span
                className="material-symbols-outlined text-label-md material-symbols-filled"
                aria-hidden="true"
              >
                {trustLevel === 'L1' ? 'fact_check' : 'check_circle'}
              </span>
              <span>{trustLevel === 'L1' ? 'Current Level' : 'Completed'}</span>
            </span>
            <h2 className="font-title text-title-lg text-light-on-surface">
              Level 1 · Basic
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Mobile OTP verified ({phoneMasked}), Government ID &amp; live selfie submitted.
            </p>
          </div>
          <p className="font-label text-label-sm text-light-on-surface-variant">
            Unlocks: Browse &amp; 1-to-1 chat
          </p>
        </article>

        {/* Level 2 */}
        <article
          className={`h-full bg-light-surface-container-lowest rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md ${
            trustLevel === 'L2'
              ? 'border-2 border-light-secondary'
              : 'border border-light-outline-variant'
          }`}
        >
          <div className="flex flex-col gap-gutter-sm">
            {trustLevel === 'L1' ? (
              <span
                role="status"
                className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                  pending
                </span>
                <span>Pending Review</span>
              </span>
            ) : trustLevel === 'L2' ? (
              <span
                role="status"
                className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md whitespace-nowrap"
              >
                <span
                  className="material-symbols-outlined text-label-md material-symbols-filled"
                  aria-hidden="true"
                >
                  fact_check
                </span>
                <span>Current Level</span>
              </span>
            ) : (
              <span
                role="status"
                className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap"
              >
                <span
                  className="material-symbols-outlined text-label-md material-symbols-filled"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span>Completed</span>
              </span>
            )}
            <h2 className="font-title text-title-lg text-light-on-surface">
              Level 2 · Document-Reviewed
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {trustLevel === 'L1'
                ? 'Upload your college admission offer letter for manual moderator review.'
                : `Admission letter approved by Campus Connect moderator on ${l2ApprovedDate || '28 Nov 2026'}.`}
            </p>
          </div>
          <p className="font-label text-label-sm text-light-secondary">
            Unlocks: Roommate matching &amp; requests
          </p>
        </article>

        {/* Level 3 */}
        <article
          className={`h-full bg-light-surface-container-lowest rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md ${
            trustLevel === 'L3'
              ? 'border-2 border-light-primary'
              : 'border border-light-outline-variant'
          }`}
        >
          <div className="flex flex-col gap-gutter-sm">
            {trustLevel === 'L3' ? (
              <span
                role="status"
                className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap"
              >
                <span
                  className="material-symbols-outlined text-label-md material-symbols-filled"
                  aria-hidden="true"
                >
                  verified
                </span>
                <span>Current Level</span>
              </span>
            ) : (
              <span
                role="status"
                className="self-start inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                  mail
                </span>
                <span>Next Action</span>
              </span>
            )}
            <h2 className="font-title text-title-lg text-light-on-surface">
              Level 3 · Verified Student
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {trustLevel === 'L3'
                ? `Official college email verified (${collegeEmail}).`
                : 'Verify your official college email via 5-minute OTP after joining campus.'}
            </p>
          </div>
          <p className="font-label text-label-sm text-light-on-surface-variant">
            Unlocks: L3 Verified Student badge
          </p>
        </article>
      </section>

      {/* Action Panels: College Email OTP + Private Document Upload */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl items-start">
        {/* College Email OTP Form */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {trustLevel === 'L3' ? 'Level 3 verified badge active' : 'Unlock Level 3 badge'}
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Enter your official institution email to receive a 6-digit OTP (valid 5 minutes, 30s resend cooldown).
            </p>
          </div>

          {trustLevel === 'L3' ? (
            <div className="p-gutter-md rounded-md bg-success-container text-on-success-container font-body text-body-md flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined material-symbols-filled" aria-hidden="true">
                verified
              </span>
              <span>Verified with {collegeEmail}</span>
            </div>
          ) : !otpStep ? (
            <form onSubmit={handleSendOtp} className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <label
                  htmlFor="college-email"
                  className="font-label text-label-md text-light-on-surface"
                >
                  College email address
                </label>
                <input
                  id="college-email"
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="aarav.mehta@mitwpu.edu.in"
                  className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                />
              </div>

              {emailError && (
                <p className="font-body text-body-sm text-light-error">{emailError}</p>
              )}

              <footer className="flex items-center gap-gutter-md">
                <button
                  type="submit"
                  disabled={emailBusy}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
                >
                  <span>{emailBusy ? 'Sending OTP...' : 'Send email OTP'}</span>
                </button>
              </footer>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <label htmlFor="email-otp" className="font-label text-label-md text-light-on-surface">
                  Enter 6-digit OTP sent to {emailInput}
                </label>
                <span className="font-label text-label-sm text-light-secondary tabular-nums">
                  Expires in {formatTimer(expirySec)}
                </span>
              </div>

              <input
                id="email-otp"
                type="text"
                maxLength={6}
                required
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit code"
                className="w-full rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-mono text-mono-md tracking-widest"
              />

              {mockOtpHint && (
                <p className="font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low rounded-md p-gutter-sm">
                  Preview OTP code: <span className="font-mono font-semibold text-light-primary">{mockOtpHint}</span>
                </p>
              )}

              {emailError && (
                <p className="font-body text-body-sm text-light-error">{emailError}</p>
              )}

              <div className="flex items-center gap-gutter-sm">
                <button
                  type="submit"
                  disabled={emailBusy || otpInput.length !== 6}
                  className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer disabled:opacity-50"
                >
                  {emailBusy ? 'Verifying...' : 'Verify email OTP'}
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || emailBusy}
                  onClick={handleSendOtp}
                  className="px-4 py-2.5 rounded-full border border-light-outline-variant text-light-on-surface font-label text-label-md cursor-pointer disabled:opacity-50"
                >
                  {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}
        </article>

        {/* Private Document Uploads */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Submitted evidence
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Accepted formats: JPG, PNG, or PDF up to 5 MB per file. Stored in private encrypted storage.
            </p>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-low"
              >
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span
                    className={`material-symbols-outlined text-title-lg ${
                      doc.status === 'Approved'
                        ? 'text-success'
                        : doc.status === 'Rejected'
                          ? 'text-light-error'
                          : 'text-light-secondary'
                    }`}
                    aria-hidden="true"
                  >
                    {doc.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="font-body text-body-md text-light-on-surface truncate">
                      {doc.fileName}
                    </p>
                    {doc.rejectionReason && (
                      <p className="font-body text-body-sm text-light-error">
                        Reason: {doc.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>
                <span
                  className={`font-label text-label-sm px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                    doc.status === 'Approved'
                      ? 'text-on-success-container bg-success-container'
                      : doc.status === 'Rejected'
                        ? 'text-light-on-error-container bg-light-error-container'
                        : doc.status === 'Pending review'
                          ? 'text-on-warning-container bg-warning-container'
                          : 'text-light-on-secondary-container bg-light-secondary-container'
                  }`}
                >
                  {doc.status}
                </span>
              </div>
            ))}
          </div>

          {/* Private Upload Trigger */}
          <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <select
                aria-label="Document type"
                value={docType}
                onChange={(e) => setDocType(e.target.value as 'admission' | 'gov_id')}
                className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-body text-body-sm"
              >
                <option value="admission">Admission offer / Fee receipt</option>
                <option value="gov_id">Government ID (Private)</option>
              </select>

              {docType === 'gov_id' ? (
                <input
                  type="text"
                  value={govIdNumber}
                  onChange={(e) => setGovIdNumber(e.target.value)}
                  placeholder="ID last 4 / number (HMAC check)"
                  className="rounded-md border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-body text-body-sm"
                />
              ) : (
                <div className="flex items-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
                  >
                    {uploading ? 'Uploading...' : 'Upload JPG / PNG / PDF'}
                  </button>
                </div>
              )}
            </div>

            {docType === 'gov_id' && (
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low cursor-pointer disabled:opacity-60"
                >
                  {uploading ? 'Uploading...' : 'Select Government ID file'}
                </button>
              </div>
            )}

            {uploadError && (
              <p className="font-body text-body-sm text-light-error">{uploadError}</p>
            )}
            {uploadSuccess && (
              <p className="font-body text-body-sm text-success">{uploadSuccess}</p>
            )}
          </div>
        </article>
      </section>
    </main>
  );
}
