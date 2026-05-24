import prisma from '../configs/db.js';

export const validateCoupon = async (code, totalPrice) => {
  if (!code) {
    throw new Error('Vui lòng nhập mã giảm giá.');
  }

  const coupon = await prisma.coupon.findUnique({
    where: { code: code.trim().toUpperCase() }
  });

  if (!coupon) {
    throw new Error('Mã giảm giá không tồn tại.');
  }

  if (!coupon.isActive) {
    throw new Error('Mã giảm giá hiện không hoạt động.');
  }

  const now = new Date();
  if (coupon.startDate && now < new Date(coupon.startDate)) {
    throw new Error('Mã giảm giá này chưa đến thời gian áp dụng.');
  }

  if (coupon.endDate && now > new Date(coupon.endDate)) {
    throw new Error('Mã giảm giá đã quá hạn sử dụng.');
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new Error('Mã giảm giá đã hết lượt sử dụng.');
  }

  if (totalPrice < coupon.minBookingAmount) {
    throw new Error(
      `Đơn đặt phòng tối thiểu ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
        coupon.minBookingAmount
      )} mới được áp dụng mã này.`
    );
  }

  // Calculate discount amount
  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = (totalPrice * coupon.discountValue) / 100;
    if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
      discountAmount = coupon.maxDiscountAmount;
    }
  } else {
    discountAmount = coupon.discountValue;
  }

  // Cap discount to not exceed total price
  if (discountAmount > totalPrice) {
    discountAmount = totalPrice;
  }

  return {
    id: coupon.id,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    discountAmount,
    finalPrice: totalPrice - discountAmount
  };
};

export const getAllCoupons = async () => {
  return await prisma.coupon.findMany({
    orderBy: { createdAt: 'desc' }
  });
};

export const createCoupon = async (data) => {
  const code = data.code.trim().toUpperCase();
  
  const existing = await prisma.coupon.findUnique({
    where: { code }
  });
  if (existing) {
    throw new Error('Mã giảm giá này đã tồn tại.');
  }

  return await prisma.coupon.create({
    data: {
      code,
      discountType: data.discountType || 'fixed',
      discountValue: parseFloat(data.discountValue),
      maxDiscountAmount: data.maxDiscountAmount ? parseFloat(data.maxDiscountAmount) : null,
      minBookingAmount: data.minBookingAmount ? parseFloat(data.minBookingAmount) : 0,
      startDate: data.startDate ? new Date(data.startDate) : null,
      endDate: data.endDate ? new Date(data.endDate) : null,
      usageLimit: data.usageLimit ? parseInt(data.usageLimit) : null,
      isActive: data.isActive !== undefined ? data.isActive : true
    }
  });
};

export const updateCoupon = async (couponId, data) => {
  const id = parseInt(couponId);
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) {
    throw new Error('Không tìm thấy mã giảm giá.');
  }

  const code = data.code ? data.code.trim().toUpperCase() : undefined;
  if (code && code !== coupon.code) {
    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) {
      throw new Error('Mã giảm giá này đã tồn tại.');
    }
  }

  return await prisma.coupon.update({
    where: { id },
    data: {
      code,
      discountType: data.discountType,
      discountValue: data.discountValue !== undefined ? parseFloat(data.discountValue) : undefined,
      maxDiscountAmount: data.maxDiscountAmount !== undefined ? (data.maxDiscountAmount ? parseFloat(data.maxDiscountAmount) : null) : undefined,
      minBookingAmount: data.minBookingAmount !== undefined ? parseFloat(data.minBookingAmount) : undefined,
      startDate: data.startDate !== undefined ? (data.startDate ? new Date(data.startDate) : null) : undefined,
      endDate: data.endDate !== undefined ? (data.endDate ? new Date(data.endDate) : null) : undefined,
      usageLimit: data.usageLimit !== undefined ? (data.usageLimit ? parseInt(data.usageLimit) : null) : undefined,
      isActive: data.isActive !== undefined ? data.isActive : undefined
    }
  });
};

export const deleteCoupon = async (couponId) => {
  const id = parseInt(couponId);
  const coupon = await prisma.coupon.findUnique({ where: { id } });
  if (!coupon) {
    throw new Error('Không tìm thấy mã giảm giá.');
  }

  return await prisma.coupon.delete({
    where: { id }
  });
};
