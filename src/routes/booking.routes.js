import { Router } from 'express';
import * as bookingController from '../controllers/booking.controller.js';
import { bookingValidation } from '../validations/booking.validation.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);

router.post('/', bookingValidation, bookingController.createBooking);
router.get('/my-bookings', bookingController.getMyBookings);
router.put('/:id/confirm', authorize('admin', 'staff'), bookingController.confirmBooking);
router.put('/:id/cancel', bookingController.cancelBooking);
router.put('/:id/check-in', authorize('admin', 'staff'), bookingController.checkInBooking);
router.put('/:id/complete', authorize('admin', 'staff'), bookingController.completeBooking);

export default router;
