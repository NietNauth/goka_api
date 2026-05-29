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

export const createUser = async (req, res, next) => {
  try {
    const adminId = req.user.id;
    const userData = req.body;
    const newUser = await userService.createUser(userData, adminId);
    return sendSuccess(res, 'Thêm mới tài khoản thành công.', newUser, 201);
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const adminId = req.user.id;
    const userId = req.params.id;
    const updateData = req.body;
    const updatedUser = await userService.updateUser(userId, updateData, adminId);
    return sendSuccess(res, 'Cập nhật tài khoản thành công.', updatedUser);
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const adminId = req.user.id;
    const userId = req.params.id;
    const deletedUser = await userService.deleteUser(userId, adminId);
    return sendSuccess(res, 'Xóa tài khoản thành công.', deletedUser);
  } catch (error) {
    next(error);
  }
};

export const blockUser = async (req, res, next) => {
  try {
    const adminId = req.user.id;
    const userId = req.params.id;
    const blockStatus = req.body.block; // boolean status toggle
    const updatedUser = await userService.blockUser(userId, blockStatus, adminId);
    const message = blockStatus ? 'Khóa tài khoản thành công.' : 'Mở khóa tài khoản thành công.';
    return sendSuccess(res, message, updatedUser);
  } catch (error) {
    next(error);
  }
};
