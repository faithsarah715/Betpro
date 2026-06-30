/**
 * checkEmail.js — SMTP configuration verifier for BETPRO.
 *
 * Confirms that EMAIL_* env vars are present and that the SMTP server
 * (Gmail by default) accepts the credentials. Run after filling in
 * EMAIL_USER / EMAIL_PASS (Gmail App Password) in your .env:
 *
 *   node --env-file=.env src/scripts/checkEmail.js
 *   node --env-file=.env src/scripts/checkEmail.js you@example.com   # also send a test email
 *
 * Exit code 0 = SMTP verified, 1 = misconfigured / auth failed.
 */
import 'dotenv/config';
import nodemailer from 'nodemailer';

const { EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE, EMAIL_USER, EMAIL_PASS, EMAIL_FROM } = process.env;

const missing = ['EMAIL_HOST', 'EMAIL_USER', 'EMAIL_PASS'].filter(k => !process.env[k]);
if (missing.length) {
  console.error('❌  SMTP not configured — missing:', missing.join(', '));
  process.exit(1);
}
if (/your_16_char_app_password|your_gmail_address/.test(`${EMAIL_USER}${EMAIL_PASS}`)) {
  console.error('❌  EMAIL_USER / EMAIL_PASS still contain placeholder values. Fill in a real Gmail App Password.');
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host:   EMAIL_HOST,
  port:   Number(EMAIL_PORT || 587),
  secure: EMAIL_SECURE === 'true',
  auth:   { user: EMAIL_USER, pass: EMAIL_PASS },
});

console.log(`→ Verifying SMTP  host=${EMAIL_HOST}:${EMAIL_PORT || 587}  user=${EMAIL_USER}`);

try {
  await transporter.verify();
  console.log('✅  SMTP connection + credentials verified.');

  const to = process.argv[2];
  if (to) {
    const info = await transporter.sendMail({
      from:    EMAIL_FROM || `BETPRO <${EMAIL_USER}>`,
      to,
      subject: 'BETPRO SMTP test ✔',
      text:    'If you can read this, BETPRO transactional email is working.',
    });
    console.log(`✅  Test email sent to ${to}  (messageId=${info.messageId})`);
  } else {
    console.log('ℹ️   Pass an address to also send a live test:  node --env-file=.env src/scripts/checkEmail.js you@example.com');
  }
  process.exit(0);
} catch (err) {
  console.error('❌  SMTP verification failed:', err.message);
  if (/Invalid login|Username and Password not accepted|BadCredentials/i.test(err.message)) {
    console.error('    → Gmail rejects normal passwords. Enable 2FA and use an App Password:');
    console.error('      https://myaccount.google.com/apppasswords');
  }
  process.exit(1);
}
