import express from 'express';
import { requireAdminKey } from '../middleware/admin.js';
import { getOdds, updateOdds, getLog } from '../controllers/adminOddsController.js';

const router = express.Router();

/* /log must be declared before /:matchId so Express doesn't treat "log" as a matchId */
router.get('/log',          requireAdminKey, getLog);
router.get('/log/:matchId', requireAdminKey, getLog);
router.get('/',             requireAdminKey, getOdds);
router.put('/:matchId',     requireAdminKey, updateOdds);

export default router;
