import { Router } from 'express';
import * as reviewController from '../controllers/review.controller.js';
import { reviewValidation } from '../validations/review.validation.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

router.post('/', authenticate, reviewValidation, reviewController.createReview);
router.get('/room/:roomId', reviewController.getRoomReviews);

// Admin / Staff routes
router.get('/stats', authenticate, authorize('admin', 'staff'), reviewController.getReviewStats);
router.get('/', authenticate, authorize('admin', 'staff'), reviewController.getAllReviews);
router.put('/:id/status', authenticate, authorize('admin', 'staff'), reviewController.updateReviewStatus);
router.put('/:id/reply', authenticate, authorize('admin', 'staff'), reviewController.replyReview);
router.delete('/:id', authenticate, authorize('admin', 'staff'), reviewController.deleteReview);

export default router;
