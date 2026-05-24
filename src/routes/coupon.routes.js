import { Router } from 'express';
import * as couponController from '../controllers/coupon.controller.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

router.get('/validate', authenticate, couponController.validate);

// Admin CRUD routes
router.get('/', authenticate, couponController.getAll);
router.post('/', authenticate, couponController.create);
router.put('/:id', authenticate, couponController.update);
router.delete('/:id', authenticate, couponController.remove);

export default router;
