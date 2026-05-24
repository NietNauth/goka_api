import * as paymentService from '../services/payment.service.js';
import { sendSuccess } from '../utils/response.js';

export const createVNPayPayment = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    // Get client IP address
    const ipAddr =
      req.headers['x-forwarded-for'] ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      req.connection.socket.remoteAddress ||
      '127.0.0.1';

    const paymentUrl = await paymentService.createVNPayUrl(bookingId, ipAddr);
    return sendSuccess(res, 'Tạo liên kết thanh toán VNPay thành công.', { paymentUrl });
  } catch (error) {
    next(error);
  }
};

export const vnpayReturnCallback = async (req, res, next) => {
  try {
    const result = await paymentService.processVNPayReturn(req.query);
    return sendSuccess(res, result.message, {
      bookingId: result.bookingId,
      success: result.success
    });
  } catch (error) {
    next(error);
  }
};

export const createMomoPayment = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    const paymentUrl = await paymentService.createMomoUrl(bookingId);
    return sendSuccess(res, 'Tạo liên kết thanh toán MoMo thành công.', { paymentUrl });
  } catch (error) {
    next(error);
  }
};

export const momoReturnCallback = async (req, res, next) => {
  try {
    const result = await paymentService.processMomoReturn(req.query);
    return sendSuccess(res, result.message, {
      bookingId: result.bookingId,
      success: result.success
    });
  } catch (error) {
    next(error);
  }
};

export const momoIpnCallback = async (req, res, next) => {
  try {
    console.log('Received MoMo IPN Callback:', req.body);
    const result = await paymentService.processMomoReturn(req.body);
    return res.status(200).json({
      partnerCode: req.body.partnerCode,
      orderId: req.body.orderId,
      requestId: req.body.requestId,
      resultCode: 0,
      message: 'Success',
      responseTime: new Date().toISOString()
    });
  } catch (error) {
    console.error('MoMo IPN Error:', error.message);
    return res.status(500).json({ error: error.message });
  }
};

export const getAllPayments = async (req, res, next) => {
  try {
    const payments = await paymentService.getAllPayments();
    return sendSuccess(res, 'Lấy danh sách giao dịch thanh toán thành công.', payments);
  } catch (error) {
    next(error);
  }
};
