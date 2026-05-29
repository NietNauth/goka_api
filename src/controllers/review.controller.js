import * as reviewService from '../services/review.service.js';
import { sendSuccess } from '../utils/response.js';

export const createReview = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const review = await reviewService.createReview(userId, req.body);
    return sendSuccess(res, 'Gửi đánh giá phòng thành công.', review, 201);
  } catch (error) {
    next(error);
  }
};

export const getRoomReviews = async (req, res, next) => {
  try {
    const roomId = req.params.roomId;
    const reviews = await reviewService.getReviewsByRoomId(roomId);
    return sendSuccess(res, 'Lấy danh sách đánh giá của phòng thành công.', reviews);
  } catch (error) {
    next(error);
  }
};

export const getAllReviews = async (req, res, next) => {
  try {
    const reviews = await reviewService.getAllReviews();
    return sendSuccess(res, 'Lấy danh sách tất cả đánh giá thành công.', reviews);
  } catch (error) {
    next(error);
  }
};

export const updateReviewStatus = async (req, res, next) => {
  try {
    const id = req.params.id;
    const { status } = req.body;
    const operatorId = req.user.id;
    const review = await reviewService.updateReviewStatus(id, status, operatorId);
    return sendSuccess(res, 'Cập nhật trạng thái đánh giá thành công.', review);
  } catch (error) {
    next(error);
  }
};

export const replyReview = async (req, res, next) => {
  try {
    const id = req.params.id;
    const { reply } = req.body;
    const operatorId = req.user.id;
    const review = await reviewService.replyReview(id, reply, operatorId);
    return sendSuccess(res, 'Phản hồi đánh giá thành công.', review);
  } catch (error) {
    next(error);
  }
};

export const deleteReview = async (req, res, next) => {
  try {
    const id = req.params.id;
    const operatorId = req.user.id;
    await reviewService.deleteReview(id, operatorId);
    return sendSuccess(res, 'Xóa đánh giá thành công.');
  } catch (error) {
    next(error);
  }
};

export const getReviewStats = async (req, res, next) => {
  try {
    const stats = await reviewService.getReviewStats();
    return sendSuccess(res, 'Lấy thống kê đánh giá thành công.', stats);
  } catch (error) {
    next(error);
  }
};

