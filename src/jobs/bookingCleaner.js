import prisma from '../configs/db.js';

const CLEANUP_INTERVAL = 60 * 1000; // run every 1 minute
const BOOKING_TIMEOUT = 20 * 60 * 1000; // 20 minutes in milliseconds

export const startBookingCleanupJob = () => {
  console.log('[Cleaner] Automatic unpaid bookings cleanup scheduler started.');

  setInterval(async () => {
    try {
      const expiryTime = new Date(Date.now() - BOOKING_TIMEOUT);

      // Find all bookings created > 20 mins ago, still pending and unpaid
      const expiredBookings = await prisma.booking.findMany({
        where: {
          bookingStatus: 'pending',
          paymentStatus: 'unpaid',
          createdAt: {
            lt: expiryTime
          }
        }
      });

      if (expiredBookings.length > 0) {
        console.log(`[Cleaner] Found ${expiredBookings.length} expired unpaid bookings. Cleaning up...`);

        for (const booking of expiredBookings) {
          await prisma.booking.update({
            where: { id: booking.id },
            data: {
              bookingStatus: 'cancelled'
            }
          });

          // Also update any pending payments for this booking to failed
          await prisma.payment.updateMany({
            where: {
              bookingId: booking.id,
              status: 'pending'
            },
            data: {
              status: 'failed'
            }
          });

          console.log(`[Cleaner] Booking #${booking.id} has been automatically cancelled due to 20-minute payment timeout. Room released.`);
        }
      }
    } catch (error) {
      console.error('[Cleaner Error] Failed to run expired booking cleanup job:', error);
    }
  }, CLEANUP_INTERVAL);
};
