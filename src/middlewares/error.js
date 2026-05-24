import { sendError } from '../utils/response.js';

export const errorHandler = (err, req, res, next) => {
  console.error(err.stack || err);

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Đã có lỗi hệ thống xảy ra.';
  const errors = process.env.NODE_ENV === 'development' ? err.stack : null;

  return sendError(res, message, errors, statusCode);
};
