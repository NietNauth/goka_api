import prisma from '../configs/db.js';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { generateToken } from '../utils/jwt.js';
import { sendVerificationEmail } from './mail.service.js';

export const register = async (userData) => {
  const { fullName, email, password, phone, avatar } = userData;

  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    throw new Error('Email đã được sử dụng bởi người dùng khác.');
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const verificationToken = crypto.randomBytes(32).toString('hex');

  const newUser = await prisma.user.create({
    data: {
      fullName,
      email,
      password: hashedPassword,
      phone,
      avatar,
      role: 'customer',
      isEmailVerified: false,
      emailVerificationToken: verificationToken
    }
  });

  // Trigger verification email notification asynchronously
  sendVerificationEmail(newUser, verificationToken).catch((err) => {
    console.error('[Mail Error] Failed to send verification email:', err);
  });

  // Exclude password
  const { password: _, ...userWithoutPassword } = newUser;
  return userWithoutPassword;
};

export const login = async (email, password) => {
  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    throw new Error('Email hoặc mật khẩu không chính xác.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new Error('Email hoặc mật khẩu không chính xác.');
  }

  // Check email verification status
  if (!user.isEmailVerified) {
    throw new Error('Tài khoản của bạn chưa được xác thực email. Vui lòng kiểm tra hộp thư để kích hoạt.');
  }

  // Check account block status
  if (user.status === 'blocked') {
    throw new Error('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên.');
  }

  const token = generateToken({ id: user.id, role: user.role });

  const { password: _, ...userWithoutPassword } = user;
  return {
    user: userWithoutPassword,
    token
  };
};

export const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) {
    throw new Error('Không tìm thấy người dùng.');
  }

  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
};

export const verifyEmail = async (token) => {
  if (!token) {
    throw new Error('Mã xác thực không hợp lệ.');
  }

  const user = await prisma.user.findFirst({
    where: { emailVerificationToken: token }
  });

  if (!user) {
    throw new Error('Mã xác thực không đúng hoặc đã hết hạn.');
  }

  // Update user as verified and clear token
  await prisma.user.update({
    where: { id: user.id },
    data: {
      isEmailVerified: true,
      emailVerificationToken: null
    }
  });

  return {
    email: user.email,
    fullName: user.fullName
  };
};

export const updateProfile = async (userId, profileData) => {
  const { fullName, email, phone, password } = profileData;

  const existingUser = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!existingUser) {
    throw new Error('Người dùng không tồn tại.');
  }

  if (email && email !== existingUser.email) {
    const emailConflict = await prisma.user.findUnique({
      where: { email }
    });
    if (emailConflict) {
      throw new Error('Email đã được sử dụng bởi người dùng khác.');
    }
  }

  const updateData = {
    fullName: fullName || existingUser.fullName,
    email: email || existingUser.email,
    phone: phone !== undefined ? phone : existingUser.phone,
  };

  if (password && password.trim() !== '') {
    updateData.password = await bcrypt.hash(password, 10);
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: updateData
  });

  const { password: _, ...userWithoutPassword } = updatedUser;
  return userWithoutPassword;
};

