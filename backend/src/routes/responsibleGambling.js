import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getLimits,
  ensureLimitsRow,
  setLimits,
  getDepositUsage,
  getBetUsage,
  getActiveSelfExclusion,
  createSelfExclusion,
} from '../models/gamblingLimitsModel.js';

const router = express.Router();

/* ── GET /api/rg/status ─────────────────────────────────────────
   Returns current limits, usage, and self-exclusion status.
   Used by deposit and bet pages to check before submission.
   ─────────────────────────────────────────────────────────────── */
router.get('/status', requireAuth, async (req, res) => {
  try {
    const uid = req.user.id;
    const [limits, depositUsage, betUsage, exclusion] = await Promise.all([
      getLimits(uid),
      getDepositUsage(uid),
      getBetUsage(uid),
      getActiveSelfExclusion(uid),
    ]);

    return res.json({
      success: true,
      limits:  limits || {},
      usage:   { deposit: depositUsage, bet: betUsage },
      exclusion: exclusion
        ? { active: true, duration: exclusion.duration, ends_at: exclusion.ends_at }
        : { active: false },
    });
  } catch (err) {
    console.error('[GET /api/rg/status]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── GET /api/rg/limits ─────────────────────────────────────────
   Returns the user's saved limits with usage data.
   ─────────────────────────────────────────────────────────────── */
router.get('/limits', requireAuth, async (req, res) => {
  try {
    const uid = req.user.id;
    const [limits, depositUsage, betUsage] = await Promise.all([
      ensureLimitsRow(uid),
      getDepositUsage(uid),
      getBetUsage(uid),
    ]);

    return res.json({
      success: true,
      limits,
      usage: { deposit: depositUsage, bet: betUsage },
    });
  } catch (err) {
    console.error('[GET /api/rg/limits]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── PUT /api/rg/limits ─────────────────────────────────────────
   Update gambling limits.
   Fields (all optional, send only what you want to change):
     daily_deposit, weekly_deposit, monthly_deposit  — ₦ amounts or null
     daily_bet                                       — ₦ stake limit or null
     session_reminder_mins                           — minutes or null (always immediate)

   Policy:
     • Making a limit stricter (lower or adding where none existed) → immediate
     • Making a limit more permissive (higher or removing) → 24-hour cooling-off
   ─────────────────────────────────────────────────────────────── */
router.put('/limits', requireAuth, async (req, res) => {
  try {
    const uid    = req.user.id;
    const body   = req.body || {};
    const FIELDS = ['daily_deposit','weekly_deposit','monthly_deposit','daily_bet','session_reminder_mins'];
    const incoming = {};

    for (const f of FIELDS) {
      if (!(f in body)) continue;
      const v = body[f];
      if (v === null || v === '' || v === undefined) {
        incoming[f] = null;
      } else {
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0) {
          return res.status(400).json({
            success: false, message: `${f} must be a positive number or null.`,
          });
        }
        if (f !== 'session_reminder_mins' && n > 0 && n < 100) {
          return res.status(400).json({
            success: false, message: `Minimum limit is ₦100.`,
          });
        }
        incoming[f] = n;
      }
    }

    if (!Object.keys(incoming).length) {
      return res.status(400).json({ success: false, message: 'No valid fields provided.' });
    }

    const result = await setLimits(uid, incoming);

    const messages = [];
    if (Object.keys(result.applied).length)  messages.push('Limits updated immediately.');
    if (Object.keys(result.pending).length) {
      const effectAt = result.pendingEffectiveAt
        ? new Date(result.pendingEffectiveAt).toLocaleString('en-NG')
        : 'in 24 hours';
      messages.push(`Some increases are pending and will take effect on ${effectAt} (24-hour cooling-off).`);
    }

    return res.json({
      success:  true,
      message:  messages.join(' '),
      limits:   result.row,
      pending:  result.pending,
      pendingEffectiveAt: result.pendingEffectiveAt,
    });
  } catch (err) {
    console.error('[PUT /api/rg/limits]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

/* ── POST /api/rg/exclude ───────────────────────────────────────
   Self-exclude the user.
   Body: { duration: '24h' | '7d' | '30d' | 'permanent' }

   Self-exclusion is immediate and cannot be cancelled during the period.
   ─────────────────────────────────────────────────────────────── */
router.post('/exclude', requireAuth, async (req, res) => {
  try {
    const uid      = req.user.id;
    const duration = req.body?.duration;

    if (!['24h','7d','30d','permanent'].includes(duration)) {
      return res.status(400).json({
        success: false,
        message: "Invalid duration. Use: '24h', '7d', '30d', or 'permanent'.",
      });
    }

    // Block if already excluded
    const existing = await getActiveSelfExclusion(uid);
    if (existing) {
      const until = existing.ends_at
        ? `until ${new Date(existing.ends_at).toLocaleDateString('en-NG')}`
        : 'permanently';
      return res.status(409).json({
        success: false,
        message: `You are already self-excluded ${until}.`,
      });
    }

    const exclusion = await createSelfExclusion(uid, duration);

    const labels = { '24h':'24 hours', '7d':'7 days', '30d':'30 days', 'permanent':'permanently' };
    return res.status(201).json({
      success:  true,
      message:  `You have been self-excluded for ${labels[duration]}. This takes effect immediately.`,
      duration,
      ends_at:  exclusion.endsAt,
    });
  } catch (err) {
    console.error('[POST /api/rg/exclude]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

export default router;
