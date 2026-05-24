import * as bookingService from '../services/booking.service.js';
import { sendSuccess } from '../utils/response.js';

export const createBooking = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const booking = await bookingService.createBooking(userId, req.body);
    return sendSuccess(res, 'Đặt phòng homestay thành công.', booking, 201);
  } catch (error) {
    next(error);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const isStaffOrAdmin = req.user.role === 'admin' || req.user.role === 'staff';
    const bookings = await bookingService.getMyBookings(userId, isStaffOrAdmin);
    return sendSuccess(res, 'Lấy danh sách đơn đặt phòng thành công.', bookings);
  } catch (error) {
    next(error);
  }
};

export const confirmBooking = async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const result = await bookingService.confirmBooking(bookingId);
    return sendSuccess(res, 'Duyệt đơn đặt phòng thành công.', result);
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const userId = req.user.id;
    const isStaffOrAdmin = req.user.role === 'admin' || req.user.role === 'staff';

    const result = await bookingService.cancelBooking(bookingId, userId, isStaffOrAdmin);
    return sendSuccess(res, 'Hủy đơn đặt phòng thành công.', result);
  } catch (error) {
    next(error);
  }
};

export const checkInBooking = async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const result = await bookingService.checkInBooking(bookingId);
    return sendSuccess(res, 'Nhận phòng thành công.', result);
  } catch (error) {
    next(error);
  }
};

export const completeBooking = async (req, res, next) => {
  try {
    const bookingId = req.params.id;
    const result = await bookingService.completeBooking(bookingId);
    return sendSuccess(res, 'Hoàn thành / Trả phòng thành công.', result);
  } catch (error) {
    next(error);
  }
};
