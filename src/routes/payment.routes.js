import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { paymentValidation } from '../validations/payment.validation.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

// Admin get all payment transactions
router.get('/', authenticate, authorize('admin', 'staff'), paymentController.getAllPayments);

// Create payment link is authenticated
router.post('/vnpay/create', authenticate, paymentValidation, paymentController.createVNPayPayment);
router.post('/momo/create', authenticate, paymentValidation, paymentController.createMomoPayment);

// Return callbacks are public (accessed by frontend/client)
router.get('/vnpay/return', paymentController.vnpayReturnCallback);
router.get('/momo/return', paymentController.momoReturnCallback);

// IPN callbacks are public (accessed by MoMo backend)
router.post('/momo/ipn', paymentController.momoIpnCallback);

export default router;
