import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

router.get('/dashboard', authenticate, authorize('admin', 'staff'), dashboardController.getDashboardStats);

export default router;
