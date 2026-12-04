export const env = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  enableDemoOtp: process.env.ENABLE_DEMO_OTP !== 'false',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  otpTtlMs: 5 * 60 * 1000,
  otpResendGapMs: 30 * 1000,
  otpMaxResendsPerHour: 5,
  otpMaxAttempts: 5,
  otpLockMs: 15 * 60 * 1000,
  sevenDaysMs: 7 * 24 * 60 * 60 * 1000,
  maxUploadBytes: 5 * 1024 * 1024,
} as const;
