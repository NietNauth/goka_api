import { body } from 'express-validator';
import { validate } from './validate.js';

export const roomValidation = validate([
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Tiêu đề phòng không được để trống.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Mô tả phòng không được để trống.'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Giá phòng phải là một số lớn hơn hoặc bằng 0.'),
  body('capacity')
    .isInt({ min: 1 })
    .withMessage('Sức chứa phòng phải là một số nguyên dương.'),
  body('status')
    .optional()
    .isIn(['available', 'maintenance', 'booked'])
    .withMessage('Trạng thái phòng không hợp lệ.')
]);
