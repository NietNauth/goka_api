import { validationResult } from 'express-validator';
import { sendError } from '../utils/response.js';

export const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map((validation) => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg
    }));

    return sendError(res, 'Dữ liệu yêu cầu không hợp lệ.', formattedErrors, 400);
  };
};
