import { body } from 'express-validator';
import { validate } from './validate.js';

export const reviewValidation = validate([
  body('roomId')
    .isInt()
    .withMessage('Mã phòng (roomId) phải là số nguyên.'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Đánh giá phải từ 1 đến 5 sao.'),
  body('comment')
    .trim()
    .notEmpty()
    .withMessage('Nội dung bình luận không được để trống.')
]);
