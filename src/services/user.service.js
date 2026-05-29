import prisma from '../configs/db.js';
import bcrypt from 'bcrypt';

/**
 * Audit Log logger helper
 */
const logAudit = (action, adminId, targetUserId, details) => {
  console.log(`[Audit Log] Action: ${action} | Operator ID: ${adminId} | Target User ID: ${targetUserId} | Details: ${details} | Timestamp: ${new Date().toISOString()}`);
};

/**
 * Get all users with status
 */
export const getAllUsers = async () => {
  return await prisma.user.findMany({
    orderBy: {
      createdAt: 'desc'
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      avatar: true,
      role: true,
      status: true,
      createdAt: true
    }
  });
};

/**
 * Create a new user (from Admin panel)
 */
export const createUser = async (userData, adminId) => {
  const { fullName, email, password, phone, role } = userData;

  // 1. Check unique email
  const existingUser = await prisma.user.findUnique({
    where: { email }
  });
  if (existingUser) {
    throw new Error('Email đã tồn tại, vui lòng sử dụng email khác.');
  }

  // 2. Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // 3. Create user (Default as active, and verify email automatically since created by Admin)
  const newUser = await prisma.user.create({
    data: {
      fullName,
      email,
      password: hashedPassword,
      phone,
      role: role || 'customer',
      status: 'active',
      isEmailVerified: true
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      avatar: true,
      role: true,
      status: true,
      createdAt: true
    }
  });

  logAudit('CREATE_USER', adminId, newUser.id, `Created new account with role ${newUser.role}`);
  return newUser;
};

/**
 * Update user information (from Admin panel)
 */
export const updateUser = async (userId, updateData, adminId) => {
  const id = parseInt(userId);
  const operatorId = parseInt(adminId);

  // 1. Check if user exists
  const user = await prisma.user.findUnique({
    where: { id }
  });
  if (!user) {
    throw new Error('Tài khoản không tồn tại.');
  }

  // 2. Check if trying to lock self
  if (updateData.status === 'blocked' && id === operatorId) {
    throw new Error('Không thể tự khóa tài khoản đang sử dụng.');
  }

  // 3. Check duplicate email if changed
  if (updateData.email && updateData.email !== user.email) {
    const existingEmail = await prisma.user.findUnique({
      where: { email: updateData.email }
    });
    if (existingEmail) {
      throw new Error('Email đã tồn tại, vui lòng sử dụng email khác.');
    }
  }

  // 4. If trying to deactivate an admin, ensure they aren't the last active admin
  if (updateData.status === 'blocked' && user.role === 'admin') {
    const activeAdminCount = await prisma.user.count({
      where: { role: 'admin', status: 'active' }
    });
    if (activeAdminCount <= 1) {
      throw new Error('Không thể khóa tài khoản Quản trị viên hoạt động cuối cùng của hệ thống.');
    }
  }

  // 5. Hash password if updated
  let hashedPassword = user.password;
  if (updateData.password && updateData.password.trim() !== '') {
    hashedPassword = await bcrypt.hash(updateData.password, 10);
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: {
      fullName: updateData.fullName || user.fullName,
      email: updateData.email || user.email,
      phone: updateData.phone !== undefined ? updateData.phone : user.phone,
      role: updateData.role || user.role,
      status: updateData.status || user.status,
      password: hashedPassword
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      avatar: true,
      role: true,
      status: true,
      createdAt: true
    }
  });

  logAudit('UPDATE_USER', adminId, id, `Updated account information. Role: ${updatedUser.role}, Status: ${updatedUser.status}`);
  return updatedUser;
};

/**
 * Delete a user
 */
export const deleteUser = async (userId, adminId) => {
  const id = parseInt(userId);
  const operatorId = parseInt(adminId);

  // 1. Check if user exists
  const user = await prisma.user.findUnique({
    where: { id }
  });
  if (!user) {
    throw new Error('Tài khoản không tồn tại.');
  }

  // 2. Cannot delete self
  if (id === operatorId) {
    throw new Error('Không thể tự xóa tài khoản đang sử dụng.');
  }

  // 3. Cannot delete last admin
  if (user.role === 'admin') {
    const adminCount = await prisma.user.count({
      where: { role: 'admin' }
    });
    if (adminCount <= 1) {
      throw new Error('Không thể xóa tài khoản Quản trị viên cuối cùng của hệ thống.');
    }
  }

  // 4. Cannot delete user with bookings or ongoing transactions
  const bookingCount = await prisma.booking.count({
    where: { userId: id }
  });
  if (bookingCount > 0) {
    throw new Error('Không thể xóa tài khoản đã có đơn đặt phòng hoặc lịch sử giao dịch. Vui lòng sử dụng tính năng khóa tài khoản.');
  }

  const deletedUser = await prisma.user.delete({
    where: { id }
  });

  logAudit('DELETE_USER', adminId, id, `Permanently deleted user account.`);
  return deletedUser;
};

/**
 * Toggle block status
 */
export const blockUser = async (userId, blockStatus, adminId) => {
  const id = parseInt(userId);
  const operatorId = parseInt(adminId);

  const user = await prisma.user.findUnique({
    where: { id }
  });

  if (!user) {
    throw new Error('Người dùng không tồn tại.');
  }

  if (blockStatus && id === operatorId) {
    throw new Error('Không thể tự khóa tài khoản đang sử dụng.');
  }

  if (blockStatus && user.role === 'admin') {
    const activeAdminCount = await prisma.user.count({
      where: { role: 'admin', status: 'active' }
    });
    if (activeAdminCount <= 1) {
      throw new Error('Không thể khóa tài khoản Quản trị viên hoạt động cuối cùng của hệ thống.');
    }
  }

  const nextStatus = blockStatus ? 'blocked' : 'active';

  const updatedUser = await prisma.user.update({
    where: { id },
    data: {
      status: nextStatus
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      avatar: true,
      role: true,
      status: true,
      createdAt: true
    }
  });

  logAudit(blockStatus ? 'BLOCK_USER' : 'UNBLOCK_USER', adminId, id, `Toggled status to ${nextStatus}`);
  return updatedUser;
};
