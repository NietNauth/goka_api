import { body } from 'express-validator';
import { validate } from './validate.js';

export const registerValidation = validate([
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Họ và tên không được để trống.'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Email không hợp lệ.'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Mật khẩu phải chứa ít nhất 6 ký tự.'),
  body('phone')
    .optional({ nullable: true })
    .trim()
    .matches(/(84|0[3|5|7|8|9])+([0-9]{8})\b/)
    .withMessage('Số điện thoại không hợp lệ.')
]);

export const loginValidation = validate([
  body('email')
    .trim()
    .isEmail()
    .withMessage('Email không hợp lệ.'),
  body('password')
    .notEmpty()
    .withMessage('Mật khẩu không được để trống.')
]);
