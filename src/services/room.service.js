import prisma from '../configs/db.js';
import { generateSlug } from '../utils/slug.js';

export const getAllRooms = async (filters = {}) => {
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 10;
  const skip = (page - 1) * limit;

  const where = {};

  if (filters.search) {
    where.title = {
      contains: filters.search
    };
  }

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.price = {};
    if (filters.minPrice !== undefined) {
      where.price.gte = parseFloat(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      where.price.lte = parseFloat(filters.maxPrice);
    }
  }

  if (filters.capacity) {
    where.capacity = {
      gte: parseInt(filters.capacity)
    };
  }

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.checkIn && filters.checkOut) {
    const checkInDate = new Date(filters.checkIn);
    const checkOutDate = new Date(filters.checkOut);

    const overlappingBookings = await prisma.booking.findMany({
      where: {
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
      },
      select: {
        roomId: true
      }
    });

    const bookingCounts = {};
    for (const b of overlappingBookings) {
      bookingCounts[b.roomId] = (bookingCounts[b.roomId] || 0) + 1;
    }

    const roomsQuantities = await prisma.room.findMany({
      select: { id: true, quantity: true }
    });

    const fullyBookedRoomIds = [];
    for (const r of roomsQuantities) {
      const bookedCount = bookingCounts[r.id] || 0;
      const qty = r.quantity || 1;
      if (bookedCount >= qty) {
        fullyBookedRoomIds.push(r.id);
      }
    }

    if (fullyBookedRoomIds.length > 0) {
      where.id = {
        notIn: fullyBookedRoomIds
      };
    }
  }

  const [total, rooms] = await Promise.all([
    prisma.room.count({ where }),
    prisma.room.findMany({
      where,
      skip,
      take: limit,
      include: {
        images: true
      },
      orderBy: {
        createdAt: 'desc'
      }
    })
  ]);

  return {
    rooms,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

export const getRoomById = async (roomId) => {
  const isNumeric = /^\d+$/.test(roomId);
  const where = isNumeric ? { id: parseInt(roomId) } : { slug: roomId };

  const room = await prisma.room.findUnique({
    where,
    include: {
      images: true,
      bookings: {
        where: {
          bookingStatus: {
            not: 'cancelled'
          }
        },
        select: {
          checkIn: true,
          checkOut: true
        }
      },
      reviews: {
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
      }
    }
  });

  if (!room) {
    throw new Error('Không tìm thấy phòng này.');
  }

  return room;
};

export const createRoom = async (roomData, files = {}) => {
  const { title, description, price, capacity, status } = roomData;
  const slug = roomData.slug ? generateSlug(roomData.slug) : generateSlug(title);

  const existingRoom = await prisma.room.findUnique({
    where: { slug }
  });

  if (existingRoom) {
    throw new Error('Tiêu đề phòng hoặc mã phòng trùng lặp tạo ra slug đã tồn tại.');
  }

  let thumbnail = null;
  if (files.thumbnail && files.thumbnail.length > 0) {
    thumbnail = `/uploads/${files.thumbnail[0].filename}`;
  }

  const newRoom = await prisma.room.create({
    data: {
      title,
      slug,
      description,
      price: parseFloat(price),
      capacity: parseInt(capacity),
      thumbnail,
      amenities: roomData.amenities || '',
      area: roomData.area ? parseInt(roomData.area) : null,
      bedCount: roomData.bedCount ? parseInt(roomData.bedCount) : null,
      quantity: roomData.quantity ? parseInt(roomData.quantity) : 1,
      status: status || 'available'
    }
  });

  if (files.images && files.images.length > 0) {
    const imagesData = files.images.map((file) => ({
      roomId: newRoom.id,
      imageUrl: `/uploads/${file.filename}`
    }));

    await prisma.roomImage.createMany({
      data: imagesData
    });
  }

  return await getRoomById(newRoom.id);
};

export const updateRoom = async (roomId, roomData, files = {}) => {
  const id = parseInt(roomId);
  const existingRoom = await prisma.room.findUnique({
    where: { id }
  });

  if (!existingRoom) {
    throw new Error('Không tìm thấy phòng cần cập nhật.');
  }

  const { title, description, price, capacity, status } = roomData;
  const updateData = {};

  if (title) {
    updateData.title = title;
  }

  if (roomData.slug !== undefined) {
    if (roomData.slug) {
      updateData.slug = generateSlug(roomData.slug);
    } else if (title) {
      updateData.slug = generateSlug(title);
    }
  } else if (title) {
    updateData.slug = generateSlug(title);
  }

  if (updateData.slug) {
    // Check if slug is duplicated elsewhere
    const duplicate = await prisma.room.findFirst({
      where: {
        slug: updateData.slug,
        NOT: { id }
      }
    });
    if (duplicate) {
      throw new Error('Tiêu đề phòng hoặc mã phòng trùng lặp tạo ra slug đã tồn tại.');
    }
  }

  if (description) updateData.description = description;
  if (price !== undefined) updateData.price = parseFloat(price);
  if (capacity !== undefined) updateData.capacity = parseInt(capacity);
  if (status) updateData.status = status;
  if (roomData.amenities !== undefined) updateData.amenities = roomData.amenities;
  if (roomData.area !== undefined) updateData.area = roomData.area ? parseInt(roomData.area) : null;
  if (roomData.bedCount !== undefined) updateData.bedCount = roomData.bedCount ? parseInt(roomData.bedCount) : null;
  if (roomData.quantity !== undefined) updateData.quantity = roomData.quantity ? parseInt(roomData.quantity) : 1;

  if (files.thumbnail && files.thumbnail.length > 0) {
    updateData.thumbnail = `/uploads/${files.thumbnail[0].filename}`;
  }

  await prisma.room.update({
    where: { id },
    data: updateData
  });

  if (files.images && files.images.length > 0) {
    // Optional: delete old room images or keep them
    // Let's delete old ones to be clean
    await prisma.roomImage.deleteMany({
      where: { roomId: id }
    });

    const imagesData = files.images.map((file) => ({
      roomId: id,
      imageUrl: `/uploads/${file.filename}`
    }));

    await prisma.roomImage.createMany({
      data: imagesData
    });
  }

  return await getRoomById(id);
};

export const deleteRoom = async (roomId) => {
  const id = parseInt(roomId);
  const existingRoom = await prisma.room.findUnique({
    where: { id }
  });

  if (!existingRoom) {
    throw new Error('Không tìm thấy phòng cần xóa.');
  }

  await prisma.room.delete({
    where: { id }
  });

  return { id };
};
