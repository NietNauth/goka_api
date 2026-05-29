import { verifyToken } from '../utils/jwt.js';
import prisma from '../configs/db.js';
import { sendError } from '../utils/response.js';

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(res, 'Quyền truy cập bị từ chối. Token không được cung cấp.', null, 410);
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded) {
      return sendError(res, 'Token không hợp lệ hoặc đã hết hạn.', null, 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id }
    });

    if (!user) {
      return sendError(res, 'Người dùng không tồn tại trên hệ thống.', null, 404);
    }

    if (user.status === 'blocked') {
      return sendError(res, 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên.', null, 401);
    }

    req.user = user;
    next();
  } catch (error) {
    return sendError(res, 'Lỗi xác thực người dùng.', error.message, 500);
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(res, 'Bạn không có quyền thực hiện hành động này.', null, 403);
    }
    next();
  };
};
