/**
 * Cash Out Routes
 *
 * GET  /api/cashout/settings        — public: is cashout globally on?
 * GET  /api/cashout/value/:betId    — JWT: eligibility + current value
 * POST /api/cashout/execute/:betId  — JWT: execute cash out
 */

import express from 'express';
import { requireAuth }  from '../middleware/auth.js';
import {
  getCashoutValue,
  executeCashout,
  getSettings,
} from '../controllers/cashoutController.js';

const router = express.Router();

router.get('/settings',         getSettings);
router.get('/value/:betId',     requireAuth, getCashoutValue);
router.post('/execute/:betId',  requireAuth, executeCashout);

export default router;
