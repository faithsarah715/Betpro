import express from 'express';
import {
  submitWithdrawal,
  getUserWithdrawals,
  adminGetWithdrawals,
  adminApproveWithdrawal,
  adminRejectWithdrawal,
  verifyBankAccount,
} from '../controllers/withdrawalController.js';
import { requireAdminKey } from '../middleware/admin.js';

const router = express.Router();

// User
router.get('/verify-account', verifyBankAccount);                            // GET  /api/withdrawals/verify-account?bank_code=058&account_number=0123456789
router.post('/', submitWithdrawal);                                          // POST /api/withdrawals
router.get('/user/:userId', getUserWithdrawals);                             // GET  /api/withdrawals/user/:userId

// Admin (legacy requireAdminKey routes — admin panel uses /api/admin/withdrawals in admin.js)
router.get('/admin', requireAdminKey, adminGetWithdrawals);
router.post('/admin/:id/approve', requireAdminKey, adminApproveWithdrawal);
router.post('/admin/:id/reject',  requireAdminKey, adminRejectWithdrawal);

export default router;
