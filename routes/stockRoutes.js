import express from 'express';
import { addStock, takeStock, getStockLogs } from '../controllers/stockController.js';
import { authenticate, authorize } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All stock routes are authenticated
router.use(authenticate);

// Both Admin and Worker can take/add stock (adjust if Admin-only)
router.post('/add', authorize('admin'), addStock);
router.post('/take', authorize('admin', 'worker'), takeStock);

// Only Admin can view detailed stock logs
router.get('/logs', authorize('admin'), getStockLogs);

export default router;
