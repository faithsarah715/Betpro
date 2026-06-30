/**
 * email.js  —  Transactional email utility for BETPRO
 *
 * Uses nodemailer with any SMTP provider.
 * If EMAIL_HOST is not configured, every send() call is a no-op so
 * the rest of the server continues to work without an email provider.
 *
 * Required .env variables (all optional — emails silently skip when absent):
 *   EMAIL_HOST     e.g. smtp.gmail.com
 *   EMAIL_PORT     e.g. 587  (defaults to 587)
 *   EMAIL_SECURE   true | false  (defaults to false — use STARTTLS on 587)
 *   EMAIL_USER     sender email address
 *   EMAIL_PASS     SMTP password or app-specific password
 *   EMAIL_FROM     display name + address  e.g. "BETPRO <noreply@betpro.com>"
 */

import nodemailer from 'nodemailer';

const HOST    = process.env.EMAIL_HOST;
const PORT    = Number(process.env.EMAIL_PORT  || 587);
const SECURE  = process.env.EMAIL_SECURE === 'true';
const USER    = process.env.EMAIL_USER;
const PASS    = process.env.EMAIL_PASS;
const FROM    = process.env.EMAIL_FROM || `BETPRO <${USER}>`;
const ENABLED = Boolean(HOST && USER && PASS);

let transporter = null;

if (ENABLED) {
  transporter = nodemailer.createTransport({
    host:   HOST,
    port:   PORT,
    secure: SECURE,
    auth:   { user: USER, pass: PASS },
    tls:    { rejectUnauthorized: process.env.NODE_ENV === 'production' },
  });

  transporter.verify().catch(err =>
    console.warn('[email] SMTP verify failed — emails will not be sent:', err.message)
  );
} else {
  if (process.env.NODE_ENV !== 'test') {
    console.log('[email] EMAIL_HOST/USER/PASS not configured — email notifications disabled.');
  }
}

/* ── Core send function ─────────────────────────────────────────────── */
export async function sendEmail({ to, subject, text, html }) {
  if (!transporter) return; /* silently skip if not configured */
  try {
    await transporter.sendMail({ from: FROM, to, subject, text, html });
  } catch (err) {
    console.error('[email] Failed to send to', to, '—', err.message);
    /* Never throw — email failure must never block a withdrawal action */
  }
}

/* ── Withdrawal email templates ─────────────────────────────────────── */
const naira = v =>
  '₦' + Number(v).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function brandHeader() {
  return `
    <div style="background:#070b12;padding:24px 32px;border-bottom:3px solid #b8f31d">
      <h1 style="color:#b8f31d;margin:0;font-family:sans-serif;font-size:22px;letter-spacing:-0.5px">
        BET<span style="color:#fff">PRO</span>
      </h1>
    </div>`;
}

function brandFooter() {
  return `
    <div style="background:#070b12;padding:20px 32px;text-align:center;margin-top:0">
      <p style="color:rgba(255,255,255,.35);font-size:11px;margin:0;font-family:sans-serif">
        © ${new Date().getFullYear()} BETPRO · This email was sent to you because you have an account with us.
      </p>
    </div>`;
}

/* ── Email verification ──────────────────────────────────────────── */
export async function sendEmailVerification({ to, full_name, link }) {
  const subject = 'Verify your BETPRO email address';
  const text = `Hi ${full_name},\n\nPlease verify your email by clicking:\n${link}\n\nLink expires in 24 hours.\n\nIf you didn't create an account, ignore this email.\n\n— BETPRO Team`;
  const html = `
    <div style="background:#0d131d;font-family:sans-serif;padding:0">
      ${brandHeader()}
      <div style="padding:32px;color:#fff">
        <h2 style="color:#fff;font-size:18px;margin:0 0 16px">Verify Your Email</h2>
        <p style="color:rgba(255,255,255,.7);line-height:1.6;margin:0 0 24px">Hi <strong>${full_name}</strong>, click the button below to verify your email address.</p>
        <a href="${link}" style="display:inline-block;background:#b8f31d;color:#0b1006;padding:14px 28px;border-radius:12px;font-weight:800;font-size:14px;text-decoration:none;margin-bottom:24px">Verify Email</a>
        <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0">Link expires in 24 hours. If you didn't sign up, ignore this email.</p>
      </div>
      ${brandFooter()}
    </div>`;
  await sendEmail({ to, subject, text, html });
}

/* ── Password reset ──────────────────────────────────────────────── */
export async function sendPasswordResetEmail({ to, full_name, link }) {
  const subject = 'Reset your BETPRO password';
  const text = `Hi ${full_name},\n\nReset your password:\n${link}\n\nExpires in 60 minutes.\n\nIf you didn't request this, ignore this email and your password remains unchanged.\n\n— BETPRO Team`;
  const html = `
    <div style="background:#0d131d;font-family:sans-serif;padding:0">
      ${brandHeader()}
      <div style="padding:32px;color:#fff">
        <h2 style="color:#fff;font-size:18px;margin:0 0 16px">Password Reset Request</h2>
        <p style="color:rgba(255,255,255,.7);line-height:1.6;margin:0 0 24px">Hi <strong>${full_name}</strong>, we received a request to reset your BETPRO password.</p>
        <a href="${link}" style="display:inline-block;background:#b8f31d;color:#0b1006;padding:14px 28px;border-radius:12px;font-weight:800;font-size:14px;text-decoration:none;margin-bottom:24px">Reset Password</a>
        <div style="background:rgba(255,91,112,.06);border:1px solid rgba(255,91,112,.2);border-radius:10px;padding:14px;margin-bottom:24px">
          <p style="color:#ff8b99;font-size:12px;margin:0">⚠️ This link expires in 60 minutes. If you didn't request a reset, ignore this email — your password will not change.</p>
        </div>
      </div>
      ${brandFooter()}
    </div>`;
  await sendEmail({ to, subject, text, html });
}

export async function sendWithdrawalSubmittedEmail({ to, full_name, amount, reference, bank_name, account_number }) {
  const subject = `Withdrawal Request Received — ${reference}`;
  const text =
    `Hi ${full_name},\n\n` +
    `We received your withdrawal request of ${naira(amount)} to ${bank_name} (${account_number}).\n\n` +
    `Reference: ${reference}\n\n` +
    `Your request is currently under review. You will be notified by email and in-app when it is processed.\n\n` +
    `If you did not make this request, please contact support immediately.\n\n` +
    `— BETPRO Team`;

  const html = `
    <div style="background:#0d131d;font-family:sans-serif;padding:0">
      ${brandHeader()}
      <div style="padding:32px;color:#fff">
        <h2 style="color:#fff;font-size:18px;margin:0 0 16px">Withdrawal Request Received</h2>
        <p style="color:rgba(255,255,255,.7);line-height:1.6;margin:0 0 24px">Hi <strong>${full_name}</strong>,</p>
        <p style="color:rgba(255,255,255,.7);line-height:1.6;margin:0 0 24px">
          We've received your withdrawal request. Here are the details:
        </p>
        <div style="background:#070b12;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:20px;margin-bottom:24px">
          <table style="width:100%;border-collapse:collapse">
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Amount</td><td style="color:#b8f31d;font-weight:700;font-size:16px;text-align:right">${naira(amount)}</td></tr>
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Bank</td><td style="color:#fff;text-align:right">${bank_name}</td></tr>
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Account</td><td style="color:#fff;text-align:right">${account_number}</td></tr>
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Reference</td><td style="color:rgba(255,255,255,.6);font-size:11px;text-align:right;font-family:monospace">${reference}</td></tr>
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Status</td><td style="text-align:right"><span style="background:rgba(251,191,36,.15);color:#fbbf24;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700">PENDING</span></td></tr>
          </table>
        </div>
        <p style="color:rgba(255,255,255,.5);font-size:12px;line-height:1.6;margin:0">
          Your request is under review. Processing typically takes 1–3 business days.
          You'll receive another email when your request is approved or if there are any issues.
        </p>
      </div>
      ${brandFooter()}
    </div>`;

  await sendEmail({ to, subject, text, html });
}

export async function sendWithdrawalApprovedEmail({ to, full_name, amount, reference, bank_name, account_number, account_name }) {
  const subject = `Withdrawal Approved — ${naira(amount)} is on its way!`;
  const text =
    `Hi ${full_name},\n\n` +
    `Great news! Your withdrawal of ${naira(amount)} has been approved.\n\n` +
    `Reference: ${reference}\n` +
    `Bank: ${bank_name}\n` +
    `Account: ${account_number} (${account_name})\n\n` +
    `The funds are being transferred to your account. Please allow 1–3 business days for the credit to reflect.\n\n` +
    `— BETPRO Team`;

  const html = `
    <div style="background:#0d131d;font-family:sans-serif;padding:0">
      ${brandHeader()}
      <div style="padding:32px;color:#fff">
        <div style="background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.25);border-radius:12px;padding:20px;margin-bottom:24px;text-align:center">
          <div style="font-size:32px;margin-bottom:8px">✅</div>
          <h2 style="color:#4ade80;margin:0;font-size:20px">Withdrawal Approved!</h2>
        </div>
        <p style="color:rgba(255,255,255,.7);line-height:1.6;margin:0 0 24px">Hi <strong>${full_name}</strong>, your withdrawal has been approved and the funds are on their way.</p>
        <div style="background:#070b12;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:20px;margin-bottom:24px">
          <table style="width:100%;border-collapse:collapse">
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Amount</td><td style="color:#4ade80;font-weight:700;font-size:18px;text-align:right">${naira(amount)}</td></tr>
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Bank</td><td style="color:#fff;text-align:right">${bank_name}</td></tr>
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Account</td><td style="color:#fff;text-align:right">${account_number} · ${account_name}</td></tr>
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Reference</td><td style="color:rgba(255,255,255,.6);font-size:11px;text-align:right;font-family:monospace">${reference}</td></tr>
            <tr><td style="color:rgba(255,255,255,.5);font-size:12px;padding:6px 0">Status</td><td style="text-align:right"><span style="background:rgba(74,222,128,.15);color:#4ade80;padding:3px 8px;border-radius:4px;font-size:11px;font-weight:700">APPROVED</span></td></tr>
          </table>
        </div>
        <p style="color:rgba(255,255,255,.5);font-size:12px;line-height:1.6;margin:0">
          Please allow 1–3 business days for the funds to reflect in your bank account. Contact support if you do not receive the funds within 5 business days.
        </p>
      </div>
      ${brandFooter()}
    </div>`;

  await sendEmail({ to, subject, text, html });
}

export async function sendWithdrawalRejectedEmail({ to, full_name, amount, reference, reason }) {
  const subject = `Withdrawal Request Declined — ${reference}`;
  const reasonLine = reason ? `Reason: ${reason}` : 'Please contact support for details.';
  const text =
    `Hi ${full_name},\n\n` +
    `Unfortunately, your withdrawal request of ${naira(amount)} (Ref: ${reference}) has been declined.\n\n` +
    `${reasonLine}\n\n` +
    `No funds have been deducted from your account. You can submit a new withdrawal request from your wallet page.\n\n` +
    `If you believe this is an error, please contact our support team.\n\n` +
    `— BETPRO Team`;

  const html = `
    <div style="background:#0d131d;font-family:sans-serif;padding:0">
      ${brandHeader()}
      <div style="padding:32px;color:#fff">
        <div style="background:rgba(255,91,112,.08);border:1px solid rgba(255,91,112,.25);border-radius:12px;padding:20px;margin-bottom:24px;text-align:center">
          <div style="font-size:32px;margin-bottom:8px">❌</div>
          <h2 style="color:#ff5b70;margin:0;font-size:20px">Withdrawal Declined</h2>
        </div>
        <p style="color:rgba(255,255,255,.7);line-height:1.6;margin:0 0 20px">Hi <strong>${full_name}</strong>,</p>
        <p style="color:rgba(255,255,255,.7);line-height:1.6;margin:0 0 24px">
          Your withdrawal request of <strong style="color:#ff5b70">${naira(amount)}</strong> (Ref: ${reference}) has been declined.
        </p>
        ${reason ? `
        <div style="background:rgba(255,91,112,.06);border:1px solid rgba(255,91,112,.2);border-radius:10px;padding:14px;margin-bottom:24px">
          <p style="color:#ff8b99;font-size:13px;margin:0"><strong>Reason:</strong> ${reason}</p>
        </div>` : ''}
        <div style="background:rgba(74,222,128,.05);border:1px solid rgba(74,222,128,.15);border-radius:10px;padding:14px;margin-bottom:24px">
          <p style="color:rgba(255,255,255,.6);font-size:12px;margin:0">
            ✅ No funds have been deducted from your account. Your balance remains unchanged.
          </p>
        </div>
        <p style="color:rgba(255,255,255,.5);font-size:12px;line-height:1.6;margin:0">
          You can submit a new withdrawal request from your wallet page. If you believe this is an error, contact our support team.
        </p>
      </div>
      ${brandFooter()}
    </div>`;

  await sendEmail({ to, subject, text, html });
}
