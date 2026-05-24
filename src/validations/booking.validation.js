import { body } from 'express-validator';
import { validate } from './validate.js';

export const bookingValidation = validate([
  body('roomId')
    .isInt()
    .withMessage('Mã phòng (roomId) phải là số nguyên.'),
  body('checkIn')
    .isISO8601()
    .withMessage('Ngày nhận phòng (checkIn) không hợp lệ.')
    .custom((value) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (new Date(value) < today) {
        throw new Error('Ngày nhận phòng không được là ngày trong quá khứ.');
      }
      return true;
    }),
  body('checkOut')
    .isISO8601()
    .withMessage('Ngày trả phòng (checkOut) không hợp lệ.')
    .custom((value, { req }) => {
      if (new Date(value) <= new Date(req.body.checkIn)) {
        throw new Error('Ngày trả phòng phải sau ngày nhận phòng.');
      }
      return true;
    })
]);
