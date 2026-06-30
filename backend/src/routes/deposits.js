import express from 'express';
import {
  submitDeposit,
  getUserDeposits,
  adminGetDeposits,
  adminApproveDeposit,
  adminRejectDeposit,
} from '../controllers/depositController.js';
import { requireAdminKey } from '../middleware/admin.js';
import { requireAuth, requireEmailVerified } from '../middleware/auth.js';

const router = express.Router();

/* User — require auth + verified email before any deposit action */
router.post('/',             requireAuth, requireEmailVerified, submitDeposit);
router.get('/user/:userId',  requireAuth, getUserDeposits);

/* Admin — kept on legacy admin-key auth (backwards-compatible) */
router.get('/admin',              requireAdminKey, adminGetDeposits);
router.post('/admin/:id/approve', requireAdminKey, adminApproveDeposit);
router.post('/admin/:id/reject',  requireAdminKey, adminRejectDeposit);

export default router;
