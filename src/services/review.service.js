import prisma from '../configs/db.js';

export const createReview = async (userId, reviewData) => {
  const { roomId, rating, comment } = reviewData;
  let rId;

  const isNumeric = /^\d+$/.test(roomId);
  if (isNumeric) {
    rId = parseInt(roomId);
  } else {
    const room = await prisma.room.findUnique({
      where: { slug: roomId },
      select: { id: true }
    });
    if (!room) {
      throw new Error('Phòng được đánh giá không tồn tại.');
    }
    rId = room.id;
  }

  const room = await prisma.room.findUnique({
    where: { id: rId }
  });

  if (!room) {
    throw new Error('Phòng được đánh giá không tồn tại.');
  }

  // Optional business rule check: verify if the user has completed a booking (checked out) for this room
  const hasCompletedStay = await prisma.booking.findFirst({
    where: {
      userId,
      roomId: rId,
      bookingStatus: 'completed'
    }
  });

  if (!hasCompletedStay) {
    throw new Error('Bạn cần hoàn thành kỳ lưu trú và trả phòng thành công mới có thể gửi đánh giá.');
  }

  // Check if the user has already submitted a review for this room
  const alreadyReviewed = await prisma.review.findFirst({
    where: {
      userId,
      roomId: rId
    }
  });

  if (alreadyReviewed) {
    throw new Error('Bạn đã gửi đánh giá cho homestay này trước đó rồi.');
  }

  const review = await prisma.review.create({
    data: {
      userId,
      roomId: rId,
      rating: parseInt(rating),
      comment
    },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          avatar: true
        }
      }
    }
  });

  return review;
};

export const getReviewsByRoomId = async (roomIdOrSlug) => {
  let targetRoomId;

  const isNumeric = /^\d+$/.test(roomIdOrSlug);
  if (isNumeric) {
    targetRoomId = parseInt(roomIdOrSlug);
  } else {
    const room = await prisma.room.findUnique({
      where: { slug: roomIdOrSlug },
      select: { id: true }
    });
    if (!room) {
      return [];
    }
    targetRoomId = room.id;
  }

  return await prisma.review.findMany({
    where: { roomId: targetRoomId },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          avatar: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

export const getAllReviews = async () => {
  return await prisma.review.findMany({
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          avatar: true
        }
      },
      room: {
        select: {
          id: true,
          title: true
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};

export const deleteReview = async (id) => {
  const rId = parseInt(id);
  const review = await prisma.review.findUnique({
    where: { id: rId }
  });

  if (!review) {
    throw new Error('Đánh giá không tồn tại.');
  }

  return await prisma.review.delete({
    where: { id: rId }
  });
};

