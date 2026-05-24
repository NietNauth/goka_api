import * as couponService from '../services/coupon.service.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const validate = async (req, res, next) => {
  try {
    const { code, totalPrice } = req.query;
    if (!code) {
      return sendError(res, 'Vui lòng nhập mã giảm giá.', 400);
    }
    
    const priceFloat = parseFloat(totalPrice || '0');
    const result = await couponService.validateCoupon(code, priceFloat);
    
    return sendSuccess(res, 'Áp dụng mã giảm giá thành công.', result);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export const getAll = async (req, res, next) => {
  try {
    const result = await couponService.getAllCoupons();
    return sendSuccess(res, 'Lấy danh sách mã giảm giá thành công.', result);
  } catch (error) {
    return sendError(res, error.message, 500);
  }
};

export const create = async (req, res, next) => {
  try {
    const result = await couponService.createCoupon(req.body);
    return sendSuccess(res, 'Tạo mã giảm giá thành công.', result, 201);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export const update = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await couponService.updateCoupon(id, req.body);
    return sendSuccess(res, 'Cập nhật mã giảm giá thành công.', result);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};

export const remove = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await couponService.deleteCoupon(id);
    return sendSuccess(res, 'Xóa mã giảm giá thành công.', result);
  } catch (error) {
    return sendError(res, error.message, 400);
  }
};
