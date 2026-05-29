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
    where: { roomId: targetRoomId, status: 'approved' },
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

export const updateReviewStatus = async (id, status, operatorId) => {
  const rId = parseInt(id);
  const review = await prisma.review.findUnique({
    where: { id: rId }
  });

  if (!review) {
    throw new Error('Đánh giá không tồn tại.');
  }

  const validStatuses = ['pending', 'approved', 'rejected', 'hidden'];
  if (!validStatuses.includes(status)) {
    throw new Error('Trạng thái kiểm duyệt không hợp lệ.');
  }

  const updatedReview = await prisma.review.update({
    where: { id: rId },
    data: { status },
    include: {
      user: { select: { fullName: true } },
      room: { select: { title: true } }
    }
  });

  console.log(`[Audit Log] Action: UPDATE_REVIEW_STATUS | Operator ID: ${operatorId} | Target Review ID: ${rId} | Details: Changed status from '${review.status}' to '${status}' | Timestamp: ${new Date().toISOString()}`);

  return updatedReview;
};

export const replyReview = async (id, reply, operatorId) => {
  const rId = parseInt(id);
  const review = await prisma.review.findUnique({
    where: { id: rId }
  });

  if (!review) {
    throw new Error('Đánh giá không tồn tại.');
  }

  if (!reply || reply.trim().length < 5) {
    throw new Error('Nội dung phản hồi không được để trống và phải có ít nhất 5 ký tự.');
  }

  const updatedReview = await prisma.review.update({
    where: { id: rId },
    data: { reply: reply.trim() },
    include: {
      user: { select: { fullName: true } },
      room: { select: { title: true } }
    }
  });

  console.log(`[Audit Log] Action: REPLY_REVIEW | Operator ID: ${operatorId} | Target Review ID: ${rId} | Details: Replied with content: "${reply.trim()}" | Timestamp: ${new Date().toISOString()}`);

  return updatedReview;
};

export const deleteReview = async (id, operatorId) => {
  const rId = parseInt(id);
  const review = await prisma.review.findUnique({
    where: { id: rId }
  });

  if (!review) {
    throw new Error('Đánh giá không tồn tại.');
  }

  const deletedReview = await prisma.review.delete({
    where: { id: rId }
  });

  console.log(`[Audit Log] Action: DELETE_REVIEW | Operator ID: ${operatorId} | Target Review ID: ${rId} | Details: Permanently deleted review by customer ID ${review.userId} on room ID ${review.roomId} | Timestamp: ${new Date().toISOString()}`);

  return deletedReview;
};

export const getReviewStats = async () => {
  const reviews = await prisma.review.findMany();
  
  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 
    ? parseFloat((reviews.reduce((acc, curr) => acc + curr.rating, 0) / totalReviews).toFixed(1))
    : 0;

  const starCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  reviews.forEach(r => {
    if (starCounts[r.rating] !== undefined) {
      starCounts[r.rating]++;
    }
  });

  // Find room with highest average rating
  const roomRatings = {};
  reviews.forEach(r => {
    if (!roomRatings[r.roomId]) {
      roomRatings[r.roomId] = { sum: 0, count: 0 };
    }
    roomRatings[r.roomId].sum += r.rating;
    roomRatings[r.roomId].count++;
  });

  let highestRoomId = null;
  let highestAvg = 0;
  Object.keys(roomRatings).forEach(roomId => {
    const avg = roomRatings[roomId].sum / roomRatings[roomId].count;
    if (avg > highestAvg) {
      highestAvg = avg;
      highestRoomId = parseInt(roomId);
    }
  });

  let highestRatedRoom = null;
  if (highestRoomId) {
    highestRatedRoom = await prisma.room.findUnique({
      where: { id: highestRoomId },
      select: { id: true, title: true }
    });
  }

  const pendingCount = await prisma.review.count({
    where: { status: 'pending' }
  });

  return {
    averageRating: avgRating,
    totalReviews,
    starCounts,
    highestRatedRoom,
    pendingCount
  };
};

