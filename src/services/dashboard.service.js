import prisma from '../configs/db.js';

export const getDashboardStats = async () => {
  const [
    totalRooms,
    totalBookings,
    totalCustomers,
    revenueResult,
    recentBookings,
    bookingStatusCounts,
    recentReviews
  ] = await Promise.all([
    prisma.room.count(),
    prisma.booking.count(),
    prisma.user.count({
      where: { role: 'customer' }
    }),
    prisma.payment.aggregate({
      where: { status: 'success' },
      _sum: {
        amount: true
      }
    }),
    prisma.booking.findMany({
      take: 5,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        },
        room: {
          select: {
            id: true,
            title: true
          }
        }
      }
    }),
    prisma.booking.groupBy({
      by: ['bookingStatus'],
      _count: {
        id: true
      }
    }),
    prisma.review.findMany({
      take: 5,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        user: {
          select: {
            fullName: true
          }
        },
        room: {
          select: {
            title: true
          }
        }
      }
    })
  ]);

  const totalRevenue = revenueResult._sum.amount || 0;

  // Format booking status count as key-value
  const statusStats = bookingStatusCounts.reduce((acc, current) => {
    acc[current.bookingStatus] = current._count.id;
    return acc;
  }, {});

  return {
    overview: {
      totalRooms,
      totalBookings,
      totalCustomers,
      totalRevenue
    },
    statusStats,
    recentBookings,
    recentReviews
  };
};
