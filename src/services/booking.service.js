import prisma from '../configs/db.js';
import { sendBookingPendingEmail } from './mail.service.js';
import { validateCoupon } from './coupon.service.js';

export const createBooking = async (userId, bookingData) => {
  const { roomId, checkIn, checkOut, couponCode } = bookingData;
  const rId = parseInt(roomId);

  const room = await prisma.room.findUnique({
    where: { id: rId }
  });

  if (!room) {
    throw new Error('Phòng đặt không tồn tại.');
  }

  if (room.status !== 'available') {
    throw new Error('Phòng này hiện đang không sẵn sàng để đặt.');
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  // Check overlap bookings based on total room quantity
  const overlappingCount = await prisma.booking.count({
    where: {
      roomId: rId,
      bookingStatus: { not: 'cancelled' },
      OR: [
        {
          checkIn: { lte: checkInDate },
          checkOut: { gt: checkInDate }
        },
        {
          checkIn: { lt: checkOutDate },
          checkOut: { gte: checkOutDate }
        },
        {
          checkIn: { gte: checkInDate },
          checkOut: { lte: checkOutDate }
        }
      ]
    }
  });

  const maxAllowedQuantity = room.quantity || 1;

  if (overlappingCount >= maxAllowedQuantity) {
    throw new Error(`Tất cả các phòng thuộc loại này (${maxAllowedQuantity} phòng) đã được đặt hết trong khoảng thời gian được chọn.`);
  }

  // Calculate nights
  const timeDiff = checkOutDate.getTime() - checkInDate.getTime();
  const nights = Math.ceil(timeDiff / (1000 * 3600 * 24));

  if (nights <= 0) {
    throw new Error('Số ngày đặt phòng phải lớn hơn 0.');
  }

  const basePrice = room.price * nights;
  let finalPrice = basePrice;
  let discountAmount = 0;
  let couponId = null;

  if (couponCode) {
    try {
      const couponValidation = await validateCoupon(couponCode, basePrice);
      discountAmount = couponValidation.discountAmount;
      couponId = couponValidation.id;
      finalPrice = couponValidation.finalPrice;
    } catch (couponError) {
      // Re-throw coupon error so the frontend is aware of validation failure
      throw new Error(`Áp dụng mã giảm giá thất bại: ${couponError.message}`);
    }
  }

  const booking = await prisma.booking.create({
    data: {
      userId,
      roomId: rId,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      totalPrice: finalPrice,
      discountAmount,
      couponId,
      bookingStatus: 'pending',
      paymentStatus: 'unpaid'
    },
    include: {
      room: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      }
    }
  });

  // If a coupon was successfully applied, increment its usage counter
  if (couponId) {
    await prisma.coupon.update({
      where: { id: couponId },
      data: { usedCount: { increment: 1 } }
    });
  }

  // Trigger email notification (asynchronous, non-blocking)
  sendBookingPendingEmail(booking, booking.user, booking.room).catch((err) => {
    console.error('[Mail Error] Failed to send pending email:', err);
  });

  return booking;
};

export const getMyBookings = async (userId, isStaffOrAdmin = false) => {
  const queryCondition = isStaffOrAdmin ? {} : { userId };

  return await prisma.booking.findMany({
    where: queryCondition,
    include: {
      room: {
        include: {
          reviews: true
        }
      },
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      },
      coupon: true,
      payments: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

export const confirmBooking = async (bookingId) => {
  const id = parseInt(bookingId);
  const booking = await prisma.booking.findUnique({
    where: { id }
  });

  if (!booking) {
    throw new Error('Không tìm thấy đơn đặt phòng.');
  }

  if (booking.bookingStatus !== 'pending') {
    throw new Error('Đơn đặt phòng này không ở trạng thái chờ duyệt.');
  }

  return await prisma.booking.update({
    where: { id },
    data: {
      bookingStatus: 'confirmed'
    },
    include: {
      room: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      }
    }
  });
};

export const cancelBooking = async (bookingId, userId, isAdmin = false) => {
  const id = parseInt(bookingId);
  const booking = await prisma.booking.findUnique({
    where: { id }
  });

  if (!booking) {
    throw new Error('Không tìm thấy đơn đặt phòng.');
  }

  if (!isAdmin && booking.userId !== userId) {
    throw new Error('Bạn không có quyền hủy đơn đặt phòng này.');
  }

  if (booking.bookingStatus === 'cancelled') {
    throw new Error('Đơn đặt phòng này đã được hủy trước đó.');
  }

  if (booking.bookingStatus === 'completed') {
    throw new Error('Không thể hủy đơn đặt phòng đã hoàn thành.');
  }

  const updatedBooking = await prisma.booking.update({
    where: { id },
    data: {
      bookingStatus: 'cancelled'
    },
    include: {
      room: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      }
    }
  });

  return updatedBooking;
};

export const checkInBooking = async (bookingId) => {
  const id = parseInt(bookingId);
  const booking = await prisma.booking.findUnique({
    where: { id }
  });

  if (!booking) {
    throw new Error('Không tìm thấy đơn đặt phòng.');
  }

  if (booking.bookingStatus !== 'confirmed') {
    throw new Error('Đơn đặt phòng này cần ở trạng thái đã xác nhận mới có thể nhận phòng.');
  }

  return await prisma.booking.update({
    where: { id },
    data: {
      bookingStatus: 'checked_in',
      actualCheckIn: new Date()
    },
    include: {
      room: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      }
    }
  });
};

export const completeBooking = async (bookingId) => {
  const id = parseInt(bookingId);
  const booking = await prisma.booking.findUnique({
    where: { id }
  });

  if (!booking) {
    throw new Error('Không tìm thấy đơn đặt phòng.');
  }

  if (booking.bookingStatus !== 'checked_in') {
    throw new Error('Chỉ có thể hoàn thành/trả phòng đối với đơn đặt phòng đang ở trạng thái đã nhận phòng.');
  }

  return await prisma.booking.update({
    where: { id },
    data: {
      bookingStatus: 'completed',
      actualCheckOut: new Date()
    },
    include: {
      room: true,
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true
        }
      }
    }
  });
};
