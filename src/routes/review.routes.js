import { Router } from 'express';
import * as reviewController from '../controllers/review.controller.js';
import { reviewValidation } from '../validations/review.validation.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

router.post('/', authenticate, reviewValidation, reviewController.createReview);
router.get('/room/:roomId', reviewController.getRoomReviews);

// Admin / Staff routes
router.get('/', authenticate, authorize('admin', 'staff'), reviewController.getAllReviews);
router.delete('/:id', authenticate, authorize('admin', 'staff'), reviewController.deleteReview);

export default router;
