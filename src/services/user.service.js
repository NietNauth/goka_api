import prisma from '../configs/db.js';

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
      createdAt: true
    }
  });
};

export const blockUser = async (userId, blockStatus) => {
  const id = parseInt(userId);
  const user = await prisma.user.findUnique({
    where: { id }
  });

  if (!user) {
    throw new Error('Người dùng không tồn tại.');
  }

  if (user.role === 'admin') {
    throw new Error('Không thể khóa tài khoản Quản trị viên.');
  }

  const nextRole = blockStatus ? 'blocked' : 'customer';

  return await prisma.user.update({
    where: { id },
    data: {
      role: nextRole
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      avatar: true,
      role: true,
      createdAt: true
    }
  });
};
