import { Router } from 'express';
import authRouter from './auth.routes.js';
import roomRouter from './room.routes.js';
import bookingRouter from './booking.routes.js';
import paymentRouter from './payment.routes.js';
import reviewRouter from './review.routes.js';
import adminRouter from './dashboard.routes.js';
import userRouter from './user.routes.js';
import couponRouter from './coupon.routes.js';

const router = Router();

router.use('/auth', authRouter);
router.use('/rooms', roomRouter);
router.use('/bookings', bookingRouter);
router.use('/payments', paymentRouter);
router.use('/reviews', reviewRouter);
router.use('/admin', adminRouter);
router.use('/users', userRouter);
router.use('/coupons', couponRouter);

export default router;
