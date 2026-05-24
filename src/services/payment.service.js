import prisma from '../configs/db.js';
import crypto from 'crypto';
import qs from 'qs';
import dotenv from 'dotenv';

dotenv.config();
import { sendBookingConfirmedEmail } from './mail.service.js';

function getDateFormat(date) {
  const pad = (n) => (n < 10 ? '0' + n : n);
  return (
    date.getFullYear() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

function sortObject(obj) {
  const sorted = {};
  const keys = Object.keys(obj).sort();
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      sorted[encodeURIComponent(key)] = encodeURIComponent(obj[key]).replace(/%20/g, '+');
    }
  }
  return sorted;
}

export const createVNPayUrl = async (bookingId, ipAddr) => {
  const bId = parseInt(bookingId);
  const booking = await prisma.booking.findUnique({
    where: { id: bId },
    include: { room: true }
  });

  if (!booking) {
    throw new Error('Đơn đặt phòng không tồn tại.');
  }

  const tmnCode = process.env.VNP_TMN_CODE;
  const secretKey = process.env.VNP_HASH_SECRET;
  const vnpUrl = process.env.VNP_URL;
  const returnUrl = process.env.VNP_RETURN_URL;

  const date = new Date();
  const createDate = getDateFormat(date);

  const uniqueStr = crypto.randomBytes(4).toString('hex').toUpperCase();
  const txnRef = `GKPAY-${booking.id}-${uniqueStr}`;
  const amount = booking.totalPrice;
  const orderInfo = `Thanh toan hoa don GOKA Homestay ma dat phong GK-${(booking.id + 100000).toString(36).toUpperCase()}`;

  let vnp_Params = {};
  vnp_Params['vnp_Version'] = '2.1.0';
  vnp_Params['vnp_Command'] = 'pay';
  vnp_Params['vnp_TmnCode'] = tmnCode;
  vnp_Params['vnp_Locale'] = 'vn';
  vnp_Params['vnp_CurrCode'] = 'VND';
  vnp_Params['vnp_TxnRef'] = txnRef;
  vnp_Params['vnp_OrderInfo'] = orderInfo;
  vnp_Params['vnp_OrderType'] = 'other';
  vnp_Params['vnp_Amount'] = amount * 100;
  vnp_Params['vnp_ReturnUrl'] = returnUrl;
  vnp_Params['vnp_IpAddr'] = ipAddr || '127.0.0.1';
  vnp_Params['vnp_CreateDate'] = createDate;

  vnp_Params = sortObject(vnp_Params);

  const signData = qs.stringify(vnp_Params, { encode: false });
  const hmac = crypto.createHmac('sha512', secretKey);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');
  vnp_Params['vnp_SecureHash'] = signed;

  const redirectUrl = vnpUrl + '?' + qs.stringify(vnp_Params, { encode: false });

  // Save payment reference
  await prisma.payment.create({
    data: {
      bookingId: booking.id,
      method: 'vnpay',
      transactionCode: txnRef,
      amount: amount,
      status: 'pending'
    }
  });

  return redirectUrl;
};

export const processVNPayReturn = async (vnp_Params) => {
  const secureHash = vnp_Params['vnp_SecureHash'];

  delete vnp_Params['vnp_SecureHash'];
  delete vnp_Params['vnp_SecureHashType'];

  const sortedParams = sortObject(vnp_Params);

  const secretKey = process.env.VNP_HASH_SECRET;
  const signData = qs.stringify(sortedParams, { encode: false });
  const hmac = crypto.createHmac('sha512', secretKey);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  if (secureHash !== signed) {
    throw new Error('Chữ ký bảo mật không khớp. Giao dịch không hợp lệ.');
  }

  const txnRef = vnp_Params['vnp_TxnRef'];
  const responseCode = vnp_Params['vnp_ResponseCode'];
  const bookingId = parseInt(txnRef.split('-')[1]);

  const payment = await prisma.payment.findFirst({
    where: { transactionCode: txnRef }
  });

  if (!payment) {
    throw new Error('Không tìm thấy giao dịch thanh toán.');
  }

  if (responseCode === '00') {
    // Payment Success
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'success' }
    });

    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        paymentStatus: 'paid',
        bookingStatus: 'confirmed'
      },
      include: {
        room: true,
        user: true
      }
    });

    // Trigger confirmation email
    sendBookingConfirmedEmail(updatedBooking, updatedBooking.user, updatedBooking.room).catch((err) => {
      console.error('[Mail Error] Failed to send confirmed email:', err);
    });

    return {
      success: true,
      bookingId,
      message: 'Thanh toán đặt phòng thành công qua VNPay.'
    };
  } else {
    // Payment Failed
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'failed' }
    });

    await prisma.booking.update({
      where: { id: bookingId },
      data: {
        bookingStatus: 'pending',
        paymentStatus: 'unpaid'
      }
    });

    return {
      success: false,
      bookingId,
      message: `Thanh toán thất bại hoặc bị hủy. Mã phản hồi: ${responseCode}`
    };
  }
};

export const createMomoUrl = async (bookingId) => {
  const bId = parseInt(bookingId);
  const booking = await prisma.booking.findUnique({
    where: { id: bId },
    include: { room: true }
  });

  if (!booking) {
    throw new Error('Đơn đặt phòng không tồn tại.');
  }

  const partnerCode = process.env.MOMO_PARTNER_CODE;
  const accessKey = process.env.MOMO_ACCESS_KEY;
  const secretKey = process.env.MOMO_SECRET_KEY;
  const endpoint = process.env.MOMO_ENDPOINT;
  const redirectUrl = process.env.MOMO_RETURN_URL;
  const ipnUrl = process.env.MOMO_NOTIFY_URL;

  const uniqueStr = crypto.randomBytes(4).toString('hex').toUpperCase();
  const orderId = `GKPAY-${booking.id}-${uniqueStr}`;
  const requestId = orderId;
  const amount = booking.totalPrice.toString();
  const orderInfo = `Thanh toan GOKA Homestay dat phong #${booking.id}`;
  const requestType = 'payWithMethod';
  const extraData = ''; 

  // Create signature raw string
  const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData}&ipnUrl=${ipnUrl}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}&redirectUrl=${redirectUrl}&requestId=${requestId}&requestType=${requestType}`;

  // Sign with HmacSHA256
  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(rawSignature)
    .digest('hex');

  // Prepare request body
  const requestBody = {
    partnerCode,
    partnerName: 'GOKA Homestay',
    storeId: 'GOKA',
    requestId,
    amount: parseInt(amount),
    orderId,
    orderInfo,
    redirectUrl,
    ipnUrl,
    lang: 'vi',
    requestType,
    extraData,
    signature
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    const data = await response.json();

    if (data && data.payUrl) {
      // Create pending payment in DB
      await prisma.payment.create({
        data: {
          bookingId: booking.id,
          method: 'momo',
          transactionCode: orderId,
          amount: booking.totalPrice,
          status: 'pending'
        }
      });

      return data.payUrl;
    } else {
      throw new Error(data.message || 'Lỗi tạo liên kết thanh toán MoMo.');
    }
  } catch (error) {
    throw new Error(`MoMo Error: ${error.message}`);
  }
};

export const processMomoReturn = async (momo_Params) => {
  const {
    partnerCode,
    orderId,
    requestId,
    amount,
    orderInfo,
    orderType,
    transId,
    resultCode,
    message,
    payType,
    responseTime,
    extraData,
    signature,
    paymentOption
  } = momo_Params;

  const accessKey = process.env.MOMO_ACCESS_KEY;
  const secretKey = process.env.MOMO_SECRET_KEY;

  // Re-create raw signature for validation
  const payOpt = paymentOption !== undefined ? `&paymentOption=${paymentOption}` : '';
  const rawSignature = `accessKey=${accessKey}&amount=${amount}&extraData=${extraData || ''}&message=${message}&orderId=${orderId}&orderInfo=${orderInfo}&partnerCode=${partnerCode}${payOpt}&requestId=${requestId}&responseTime=${responseTime}&resultCode=${resultCode}&transId=${transId}`;

  const calculatedSignature = crypto
    .createHmac('sha256', secretKey)
    .update(rawSignature)
    .digest('hex');

  if (signature !== calculatedSignature) {
    console.warn('MoMo signature mismatch. Received:', signature, 'Calculated:', calculatedSignature);
  }

  const bookingId = parseInt(orderId.split('-')[1]);

  const payment = await prisma.payment.findFirst({
    where: { transactionCode: orderId }
  });

  if (!payment) {
    throw new Error('Không tìm thấy giao dịch thanh toán MoMo.');
  }

  if (parseInt(resultCode) === 0) {
    // Success
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'success', transactionCode: `${orderId}_${transId}` }
    });

    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        paymentStatus: 'paid',
        bookingStatus: 'confirmed'
      },
      include: {
        room: true,
        user: true
      }
    });

    // Trigger confirmation email
    sendBookingConfirmedEmail(updatedBooking, updatedBooking.user, updatedBooking.room).catch((err) => {
      console.error('[Mail Error] Failed to send confirmed email:', err);
    });

    return {
      success: true,
      bookingId,
      message: 'Thanh toán đặt phòng thành công qua MoMo.'
    };
  } else {
    // Failed
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'failed' }
    });

    await prisma.booking.update({
      where: { id: bookingId },
      data: {
        bookingStatus: 'pending',
        paymentStatus: 'unpaid'
      }
    });

    return {
      success: false,
      bookingId,
      message: `Thanh toán MoMo thất bại. Lỗi: ${message} (Mã: ${resultCode})`
    };
  }
};

export const getAllPayments = async () => {
  return await prisma.payment.findMany({
    orderBy: {
      createdAt: 'desc'
    }
  });
};
