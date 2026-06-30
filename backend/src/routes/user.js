import express from 'express';
import { getUserById } from '../controllers/userController.js';

const router = express.Router();

// GET /api/user/:id
router.get('/:id', getUserById);

export default router;
