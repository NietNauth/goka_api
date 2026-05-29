import nodemailer from 'nodemailer';

// Dynamic transporter builder
const getTransporter = async () => {
  const isSmtpConfigured = process.env.MAIL_USER && process.env.MAIL_PASS;

  if (isSmtpConfigured) {
    return nodemailer.createTransport({
      host: process.env.MAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.MAIL_PORT || '587'),
      secure: process.env.MAIL_PORT === '465', // true for 465, false for other ports
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS
      }
    });
  }

  // Fallback: Create dynamic Ethereal test SMTP account (zero-config, for development)
  try {
    const testAccount = await nodemailer.createTestAccount();
    console.log('[Mail Service] Ethereal dynamic test account created. (No real SMTP provided in .env)');
    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
  } catch (error) {
    console.error('[Mail Service Error] Failed to create Ethereal fallback account:', error.message);
    return null;
  }
};

const formatCurrency = (val) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
};

const getBookingCode = (id) => {
  if (!id) return '';
  return `GK-${(id + 100000).toString(36).toUpperCase()}`;
};

export const sendBookingPendingEmail = async (booking, user, room) => {
  try {
    const transporter = await getTransporter();
    if (!transporter) return;

    const fromAddress = process.env.MAIL_FROM || '"GOKA Homestay" <no-reply@goka.vn>';
    const checkInStr = new Date(booking.checkIn).toLocaleDateString('vi-VN');
    const checkOutStr = new Date(booking.checkOut).toLocaleDateString('vi-VN');

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; border-radius: 16px; background-color: #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
        <div style="text-align: center; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #f6f6f6;">
          <h2 style="color: #0f172a; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">GOKA HOMESTAY</h2>
          <p style="color: #64748b; font-size: 13px; margin: 4px 0 0 0;">Yêu cầu giữ phòng của bạn đang chờ thanh toán</p>
        </div>

        <div style="background-color: #fef3c7; border: 1px solid #fde68a; border-radius: 12px; padding: 16px; margin-bottom: 24px; text-align: center;">
          <p style="color: #b45309; font-size: 13px; font-weight: 700; margin: 0;">⚠️ LƯU Ý THỜI GIAN GIỮ PHÒNG</p>
          <p style="color: #d97706; font-size: 12px; font-weight: 500; margin: 4px 0 0 0;">
            Hệ thống giữ phòng của bạn trong vòng <b>20 phút</b>. Vui lòng thanh toán trước khi thời gian hết hạn, nếu không phòng sẽ được giải phóng cho khách hàng khác.
          </p>
        </div>

        <div style="margin-bottom: 24px;">
          <h4 style="color: #334155; margin: 0 0 12px 0; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Chi tiết đơn đặt phòng ${getBookingCode(booking.id)}</h4>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Tên khách hàng:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 600; border-bottom: 1px solid #f1f5f9;">${user.fullName}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Số điện thoại:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 600; border-bottom: 1px solid #f1f5f9;">${user.phone || 'Chưa cung cấp'}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Tên căn phòng:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 600; border-bottom: 1px solid #f1f5f9;">${room.title}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Thời gian nhận phòng:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 600; border-bottom: 1px solid #f1f5f9;">${checkInStr}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Thời gian trả phòng:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 600; border-bottom: 1px solid #f1f5f9;">${checkOutStr}</td>
            </tr>
            <tr style="background-color: #f8fafc;">
              <td style="color: #0f172a; padding: 12px 8px; font-weight: 700; border-radius: 8px 0 0 8px;">Tổng cộng thanh toán:</td>
              <td style="color: #0284c7; padding: 12px 8px; text-align: right; font-weight: 800; font-size: 16px; border-radius: 0 8px 8px 0;">${formatCurrency(booking.totalPrice)}</td>
            </tr>
          </table>
        </div>

        <div style="text-align: center; margin-bottom: 24px;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}/my-bookings" style="display: inline-block; background-color: #0284c7; color: #ffffff; padding: 12px 28px; border-radius: 12px; font-weight: 700; text-decoration: none; font-size: 13px; box-shadow: 0 4px 6px rgba(2,132,199,0.15);">
            Thanh toán phòng ngay
          </a>
        </div>

        <div style="text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f6f6f6; padding-top: 20px;">
          <p style="margin: 0;">Mọi thắc mắc vui lòng liên hệ hotline: 0987-654-321 hoặc gửi email hỗ trợ về support@goka.vn</p>
          <p style="margin: 4px 0 0 0;">GOKA Homestay &copy; 2026 - Hạ Long, Quảng Ninh</p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: user.email,
      subject: `[GOKA Homestay] Xác nhận đặt phòng ${getBookingCode(booking.id)} - Đang chờ thanh toán`,
      html: htmlContent
    });

    const isTest = transporter.options.host.includes('ethereal');
    if (isTest) {
      console.log(`[Mail Pending Sent] Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    } else {
      console.log(`[Mail Pending Sent] Email sent successfully to ${user.email}`);
    }
  } catch (error) {
    console.error('[Mail Service Error] Failed to send pending booking email:', error);
  }
};

export const sendBookingConfirmedEmail = async (booking, user, room) => {
  try {
    const transporter = await getTransporter();
    if (!transporter) return;

    const fromAddress = process.env.MAIL_FROM || '"GOKA Homestay" <no-reply@goka.vn>';
    const checkInStr = new Date(booking.checkIn).toLocaleDateString('vi-VN');
    const checkOutStr = new Date(booking.checkOut).toLocaleDateString('vi-VN');

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; border-radius: 16px; background-color: #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
        <div style="text-align: center; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #f6f6f6;">
          <div style="display: inline-block; background-color: #d1fae5; border-radius: 50%; padding: 12px; margin-bottom: 12px;">
            <svg style="width: 32px; height: 32px; fill: none; stroke: #059669; stroke-width: 2.5;" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h2 style="color: #059669; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">XÁC NHẬN ĐẶT PHÒNG THÀNH CÔNG</h2>
          <p style="color: #64748b; font-size: 13px; margin: 4px 0 0 0;">Chào mừng bạn đến với GOKA Homestay</p>
        </div>

        <div style="margin-bottom: 24px; color: #334155; font-size: 13px; line-height: 1.6;">
          <p style="margin: 0;">Chào <b>${user.fullName}</b>,</p>
          <p style="margin: 8px 0 0 0;">
            Giao dịch thanh toán của bạn đã được kiểm chứng và ghi nhận thành công! Lịch đặt phòng homestay của bạn đã được hệ thống chính thức xác nhận bảo mật. Dưới đây là thông tin chi tiết kỳ nghỉ dưỡng của bạn.
          </p>
        </div>

        <div style="margin-bottom: 24px;">
          <h4 style="color: #334155; margin: 0 0 12px 0; font-size: 14px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Thông tin đặt phòng thức thời</h4>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Mã giao dịch đặt:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 700; border-bottom: 1px solid #f1f5f9;">${getBookingCode(booking.id)}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Tên phòng homestay:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 600; border-bottom: 1px solid #f1f5f9;">${room.title}</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Thời gian nhận phòng:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 600; border-bottom: 1px solid #f1f5f9;">${checkInStr} (Sau 14:00)</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Thời gian trả phòng:</td>
              <td style="color: #0f172a; padding: 8px 0; text-align: right; font-weight: 600; border-bottom: 1px solid #f1f5f9;">${checkOutStr} (Trước 12:00)</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Trạng thái đặt phòng:</td>
              <td style="color: #059669; padding: 8px 0; text-align: right; font-weight: 700; border-bottom: 1px solid #f1f5f9;">Đã xác nhận</td>
            </tr>
            <tr>
              <td style="color: #64748b; padding: 8px 0; border-bottom: 1px solid #f1f5f9;">Trạng thái thanh toán:</td>
              <td style="color: #0284c7; padding: 8px 0; text-align: right; font-weight: 700; border-bottom: 1px solid #f1f5f9;">Đã thanh toán</td>
            </tr>
            <tr style="background-color: #f0fdf4;">
              <td style="color: #0f172a; padding: 12px 8px; font-weight: 700; border-radius: 8px 0 0 8px;">Đã thanh toán tổng cộng:</td>
              <td style="color: #059669; padding: 12px 8px; text-align: right; font-weight: 800; font-size: 16px; border-radius: 0 8px 8px 0;">${formatCurrency(booking.totalPrice)}</td>
            </tr>
          </table>
        </div>

        <div style="background-color: #f8fafc; border-radius: 12px; padding: 16px; margin-bottom: 24px; font-size: 12px; color: #475569; line-height: 1.5;">
          <p style="font-weight: 700; color: #334155; margin: 0 0 6px 0;">📍 LƯU Ý KHI NHẬN PHÒNG</p>
          <ul style="margin: 0; padding-left: 18px;">
            <li>Khi đến nhận phòng, quý khách vui lòng đọc họ tên, số điện thoại hoặc xuất trình mã đơn đặt phòng <b>${getBookingCode(booking.id)}</b> để được hỗ trợ check-in nhanh nhất.</li>
            <li>Nếu có bất kỳ thay đổi nào về lịch trình, vui lòng thông báo trước ít nhất 24 giờ.</li>
          </ul>
        </div>

        <div style="text-align: center; margin-bottom: 24px;">
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3001'}/my-bookings" style="display: inline-block; background-color: #059669; color: #ffffff; padding: 12px 28px; border-radius: 12px; font-weight: 700; text-decoration: none; font-size: 13px; box-shadow: 0 4px 6px rgba(5,150,105,0.15);">
            Xem Lịch Sử Đặt Phòng
          </a>
        </div>

        <div style="text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f6f6f6; padding-top: 20px;">
          <p style="margin: 0;">Mọi thắc mắc vui lòng liên hệ hotline: 0987-654-321 hoặc gửi email hỗ trợ về support@goka.vn</p>
          <p style="margin: 4px 0 0 0;">GOKA Homestay &copy; 2026 - Hạ Long, Quảng Ninh</p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: user.email,
      subject: `[GOKA Homestay] Xác nhận đặt phòng thành công ${getBookingCode(booking.id)}`,
      html: htmlContent
    });

    const isTest = transporter.options.host.includes('ethereal');
    if (isTest) {
      console.log(`[Mail Confirmed Sent] Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    } else {
      console.log(`[Mail Confirmed Sent] Email sent successfully to ${user.email}`);
    }
  } catch (error) {
    console.error('[Mail Service Error] Failed to send confirmed booking email:', error);
  }
};

export const sendVerificationEmail = async (user, token) => {
  try {
    const transporter = await getTransporter();
    if (!transporter) return;

    const fromAddress = process.env.MAIL_FROM || '"GOKA Homestay" <no-reply@goka.vn>';
    const verificationUrl = `http://localhost:5000/api/auth/verify-email?token=${token}`;

    const htmlContent = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; border-radius: 16px; background-color: #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.03);">
        <div style="text-align: center; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #f6f6f6;">
          <h2 style="color: #0f172a; margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">GOKA HOMESTAY</h2>
          <p style="color: #64748b; font-size: 13px; margin: 4px 0 0 0;">Xác thực tài khoản của bạn để đăng nhập</p>
        </div>

        <div style="margin-bottom: 24px; color: #334155; font-size: 13px; line-height: 1.6;">
          <p style="margin: 0;">Chào <b>${user.fullName}</b>,</p>
          <p style="margin: 8px 0 0 0;">
            Cảm ơn bạn đã đăng ký tài khoản thành viên tại GOKA Homestay. Để kích hoạt tài khoản và trải nghiệm dịch vụ đặt phòng trực tuyến cao cấp của chúng tôi, vui lòng click vào nút xác thực bên dưới.
          </p>
        </div>

        <div style="text-align: center; margin-bottom: 28px;">
          <a href="${verificationUrl}" style="display: inline-block; background-color: #0284c7; color: #ffffff; padding: 14px 32px; border-radius: 12px; font-weight: 700; text-decoration: none; font-size: 13px; box-shadow: 0 4px 6px rgba(2,132,199,0.15);">
            Kích hoạt tài khoản của tôi
          </a>
        </div>

        <div style="background-color: #f8fafc; border-radius: 12px; padding: 14px; margin-bottom: 24px; font-size: 11px; color: #64748b; line-height: 1.5; text-align: center;">
          <p style="margin: 0;">Nếu nút bấm trên không hoạt động, bạn có thể sao chép và dán liên kết dưới đây vào trình duyệt của mình:</p>
          <p style="margin: 6px 0 0 0; word-break: break-all;"><a href="${verificationUrl}" style="color: #0284c7; font-weight: 600;">${verificationUrl}</a></p>
        </div>

        <div style="text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #f6f6f6; padding-top: 20px;">
          <p style="margin: 0;">Mọi thắc mắc vui lòng liên hệ hotline: 0987-654-321 hoặc gửi email hỗ trợ về support@goka.vn</p>
          <p style="margin: 4px 0 0 0;">GOKA Homestay &copy; 2026 - Hạ Long, Quảng Ninh</p>
        </div>
      </div>
    `;

    const info = await transporter.sendMail({
      from: fromAddress,
      to: user.email,
      subject: '[GOKA Homestay] Kích hoạt và xác thực tài khoản của bạn',
      html: htmlContent
    });

    const isTest = transporter.options.host.includes('ethereal');
    if (isTest) {
      console.log(`[Mail Verification Sent] Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    } else {
      console.log(`[Mail Verification Sent] Email verification sent successfully to ${user.email}`);
    }
  } catch (error) {
    console.error('[Mail Service Error] Failed to send verification email:', error);
  }
};
