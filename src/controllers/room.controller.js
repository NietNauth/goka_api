import * as roomService from '../services/room.service.js';
import { sendSuccess } from '../utils/response.js';

export const getAllRooms = async (req, res, next) => {
  try {
    const { rooms, pagination } = await roomService.getAllRooms(req.query);
    return sendSuccess(res, 'Lấy danh sách phòng thành công.', { rooms, pagination });
  } catch (error) {
    next(error);
  }
};

export const getRoomById = async (req, res, next) => {
  try {
    const room = await roomService.getRoomById(req.params.id);
    return sendSuccess(res, 'Lấy chi tiết phòng thành công.', room);
  } catch (error) {
    next(error);
  }
};

export const createRoom = async (req, res, next) => {
  try {
    const newRoom = await roomService.createRoom(req.body, req.files);
    return sendSuccess(res, 'Tạo phòng homestay mới thành công.', newRoom, 201);
  } catch (error) {
    next(error);
  }
};

export const updateRoom = async (req, res, next) => {
  try {
    const updatedRoom = await roomService.updateRoom(req.params.id, req.body, req.files);
    return sendSuccess(res, 'Cập nhật thông tin phòng thành công.', updatedRoom);
  } catch (error) {
    next(error);
  }
};

export const deleteRoom = async (req, res, next) => {
  try {
    const result = await roomService.deleteRoom(req.params.id);
    return sendSuccess(res, 'Xóa phòng homestay thành công.', result);
  } catch (error) {
    next(error);
  }
};
