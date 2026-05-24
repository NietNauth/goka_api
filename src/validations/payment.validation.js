import { body } from 'express-validator';
import { validate } from './validate.js';

export const paymentValidation = validate([
  body('bookingId')
    .isInt()
    .withMessage('Mã đặt phòng (bookingId) phải là số nguyên.')
]);
