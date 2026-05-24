import * as dashboardService from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/response.js';

export const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await dashboardService.getDashboardStats();
    return sendSuccess(res, 'Lấy dữ liệu thống kê hệ thống thành công.', stats);
  } catch (error) {
    next(error);
  }
};
