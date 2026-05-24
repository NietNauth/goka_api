import * as userService from '../services/user.service.js';
import { sendSuccess } from '../utils/response.js';

export const getAllUsers = async (req, res, next) => {
  try {
    const users = await userService.getAllUsers();
    return sendSuccess(res, 'Lấy danh sách người dùng thành công.', users);
  } catch (error) {
    next(error);
  }
};

export const blockUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const blockStatus = req.body.block; // boolean or nextRole check
    const updatedUser = await userService.blockUser(userId, blockStatus);
    const message = blockStatus ? 'Khóa tài khoản thành công.' : 'Mở khóa tài khoản thành công.';
    return sendSuccess(res, message, updatedUser);
  } catch (error) {
    next(error);
  }
};
