import { body } from 'express-validator';
import { validate } from './validate.js';

export const createUserValidation = validate([
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Họ và tên không được để trống.'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Email không hợp lệ.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Mật khẩu phải chứa ít nhất 8 ký tự.')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Mật khẩu phải bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.'),
  body('phone')
    .trim()
    .matches(/(84|0[3|5|7|8|9])+([0-9]{8})\b/)
    .withMessage('Số điện thoại không đúng định dạng.'),
  body('role')
    .trim()
    .isIn(['admin', 'staff', 'customer'])
    .withMessage('Vai trò người dùng không hợp lệ.')
]);

export const updateUserValidation = validate([
  body('fullName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Họ và tên không được để trống.'),
  body('phone')
    .optional()
    .trim()
    .matches(/(84|0[3|5|7|8|9])+([0-9]{8})\b/)
    .withMessage('Số điện thoại không đúng định dạng.'),
  body('role')
    .optional()
    .trim()
    .isIn(['admin', 'staff', 'customer'])
    .withMessage('Vai trò người dùng không hợp lệ.'),
  body('status')
    .optional()
    .trim()
    .isIn(['active', 'blocked'])
    .withMessage('Trạng thái tài khoản không hợp lệ.')
]);
