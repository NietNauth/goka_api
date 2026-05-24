import app from './app.js';
import prisma from './configs/db.js';
import { startBookingCleanupJob } from './jobs/bookingCleaner.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();
    console.log('Kết nối cơ sở dữ liệu MySQL thành công thông qua Prisma.');

    app.listen(PORT, () => {
      console.log(`GOKA Homestay API Server đang chạy tại port: ${PORT}`);
      // Start background cleaning job
      startBookingCleanupJob();
    });
  } catch (error) {
    console.error('Không thể kết nối với cơ sở dữ liệu khi khởi động server:', error);
    process.exit(1);
  }
}

startServer();
