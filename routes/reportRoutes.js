
import express from 'express';
import { getDailyReport, getActivityReport } from '../controllers/reportController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/daily', authenticate, authorize('admin'), getDailyReport);
router.get('/activities', authenticate, authorize('admin'), getActivityReport);

export default router;

