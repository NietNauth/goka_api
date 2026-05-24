import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  await prisma.payment.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.coupon.deleteMany({});
  await prisma.roomImage.deleteMany({});
  await prisma.room.deleteMany({});
  await prisma.user.deleteMany({});

  const hashedPassword = await bcrypt.hash('admin123', 10);
  const staffPassword = await bcrypt.hash('staff123', 10);
  const customerPassword = await bcrypt.hash('customer123', 10);

  // Seed Users
  await prisma.user.create({
    data: {
      fullName: 'GOKA Admin',
      email: 'admin@goka.vn',
      password: hashedPassword,
      phone: '0987654321',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde',
      role: 'admin',
      isEmailVerified: true
    }
  });

  await prisma.user.create({
    data: {
      fullName: 'GOKA Staff',
      email: 'staff@goka.vn',
      password: staffPassword,
      phone: '0988888888',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2',
      role: 'staff',
      isEmailVerified: true
    }
  });

  const customer = await prisma.user.create({
    data: {
      fullName: 'Nguyen Van A',
      email: 'customer@goka.vn',
      password: customerPassword,
      phone: '0123456789',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330',
      role: 'customer',
      isEmailVerified: true
    }
  });

  // Seed Rooms
  const room1 = await prisma.room.create({
    data: {
      title: 'Deluxe Ocean View Room',
      slug: 'deluxe-ocean-view-room',
      description: 'Chỗ nghỉ lý tưởng với tầm nhìn hướng biển tuyệt đẹp, trang bị đầy đủ tiện nghi cao cấp, giường cỡ King, ban công riêng và bồn tắm sang trọng.',
      price: 1500000,
      capacity: 2,
      thumbnail: 'https://images.unsplash.com/photo-1611891405120-449e29a99793',
      status: 'available',
      images: {
        create: [
          { imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b' },
          { imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427' }
        ]
      }
    }
  });

  const room2 = await prisma.room.create({
    data: {
      title: 'Family Suite Garden View',
      slug: 'family-suite-garden-view',
      description: 'Phòng gia đình rộng rãi gồm 2 phòng ngủ riêng biệt, phòng khách sang trọng, bếp nhỏ đầy đủ dụng cụ và view vườn cây xanh mát bình yên.',
      price: 2500000,
      capacity: 4,
      thumbnail: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461',
      status: 'available',
      images: {
        create: [
          { imageUrl: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a' },
          { imageUrl: 'https://images.unsplash.com/photo-1591088398332-8a7791972843' }
        ]
      }
    }
  });

  const room3 = await prisma.room.create({
    data: {
      title: 'Standard Cozy Studio',
      slug: 'standard-cozy-studio',
      description: 'Căn hộ studio ấm cúng đầy đủ tiện nghi cho các bạn trẻ thích sự đơn giản và riêng tư. Tích hợp bếp nhỏ và bàn làm việc tiện lợi.',
      price: 800000,
      capacity: 2,
      thumbnail: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511',
      status: 'available',
      images: {
        create: [
          { imageUrl: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af' }
        ]
      }
    }
  });

  // Seed Booking, Review & Payment for mock dashboard stats
  const checkInDate = new Date();
  checkInDate.setDate(checkInDate.getDate() + 1);
  const checkOutDate = new Date();
  checkOutDate.setDate(checkOutDate.getDate() + 4);

  const booking = await prisma.booking.create({
    data: {
      userId: customer.id,
      roomId: room1.id,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      totalPrice: room1.price * 3,
      bookingStatus: 'confirmed',
      paymentStatus: 'paid'
    }
  });

  await prisma.payment.create({
    data: {
      bookingId: booking.id,
      method: 'vnpay',
      transactionCode: 'VNP12345678',
      amount: room1.price * 3,
      status: 'success'
    }
  });

  await prisma.review.create({
    data: {
      userId: customer.id,
      roomId: room1.id,
      rating: 5,
      comment: 'Homestay rất đẹp, sạch sẽ và chủ nhà vô cùng thân thiện. View biển cực kỳ chill!'
    }
  });

  // Seed Coupons
  await prisma.coupon.create({
    data: {
      code: 'GOKANEW',
      discountType: 'percentage',
      discountValue: 10,
      maxDiscountAmount: 300000,
      minBookingAmount: 1000000,
      isActive: true
    }
  });

  await prisma.coupon.create({
    data: {
      code: 'GOKA50K',
      discountType: 'fixed',
      discountValue: 50000,
      minBookingAmount: 500000,
      isActive: true
    }
  });

  await prisma.coupon.create({
    data: {
      code: 'HE2026',
      discountType: 'percentage',
      discountValue: 20,
      maxDiscountAmount: 500000,
      minBookingAmount: 1500000,
      isActive: true
    }
  });

  console.log('Seed database successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
