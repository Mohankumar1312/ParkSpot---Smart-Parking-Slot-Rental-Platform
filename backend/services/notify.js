/**
 * Notification service — email via Nodemailer + SMTP.
 * Set SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS in .env.
 * Falls back to console.log in development so the app still works without SMTP.
 */
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const send = async ({ to, subject, html }) => {
  if (!process.env.SMTP_USER) {
    // Dev fallback — just log
    console.log(`[notify] TO: ${to} | SUBJECT: ${subject}`);
    return;
  }
  await transporter.sendMail({
    from: `"ParkSpot" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
  });
};

// ── Templates ────────────────────────────────────────────────

exports.bookingConfirmed = async ({ userEmail, userName, slotTitle, slotAddress, startTime, endTime, totalAmount, bookingId }) => {
  await send({
    to: userEmail,
    subject: `Booking confirmed — ${slotTitle}`,
    html: `
      <div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;background:#f7f8fa;border-radius:12px;">
        <h2 style="color:#2563eb;margin-bottom:4px;">Booking Confirmed ✓</h2>
        <p style="color:#374151;">Hi ${userName}, your parking slot is reserved.</p>
        <div style="background:#fff;border-radius:8px;padding:20px;margin:20px 0;border:1px solid #e2e5eb;">
          <p style="margin:0 0 8px;font-weight:600;font-size:1rem;">${slotTitle}</p>
          <p style="margin:0 0 4px;color:#6b7280;font-size:0.875rem;">📍 ${slotAddress}</p>
          <hr style="border:none;border-top:1px solid #e2e5eb;margin:12px 0;">
          <table style="width:100%;font-size:0.875rem;">
            <tr><td style="color:#6b7280;padding:4px 0;">From</td><td style="text-align:right;font-weight:500;">${new Date(startTime).toLocaleString()}</td></tr>
            <tr><td style="color:#6b7280;padding:4px 0;">To</td><td style="text-align:right;font-weight:500;">${new Date(endTime).toLocaleString()}</td></tr>
            <tr><td style="color:#6b7280;padding:4px 0;">Amount</td><td style="text-align:right;font-weight:700;color:#2563eb;">₹${totalAmount}</td></tr>
            <tr><td style="color:#6b7280;padding:4px 0;">Booking ID</td><td style="text-align:right;font-size:0.75rem;color:#9ca3af;">${bookingId}</td></tr>
          </table>
        </div>
        <p style="color:#6b7280;font-size:0.8rem;">Show this confirmation when you arrive at the parking location.</p>
      </div>
    `,
  });
};

exports.bookingCancelled = async ({ userEmail, userName, slotTitle, bookingId }) => {
  await send({
    to: userEmail,
    subject: `Booking cancelled — ${slotTitle}`,
    html: `
      <div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;">
        <h2 style="color:#ef4444;">Booking Cancelled</h2>
        <p>Hi ${userName}, your booking for <strong>${slotTitle}</strong> has been cancelled.</p>
        <p style="color:#9ca3af;font-size:0.8rem;">Booking ID: ${bookingId}</p>
        <p>If you didn't request this, please contact support.</p>
      </div>
    `,
  });
};

exports.newBookingForOwner = async ({ ownerEmail, ownerName, userName, slotTitle, startTime, endTime }) => {
  await send({
    to: ownerEmail,
    subject: `New booking request — ${slotTitle}`,
    html: `
      <div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;">
        <h2 style="color:#2563eb;">New Booking Request</h2>
        <p>Hi ${ownerName}, <strong>${userName}</strong> has booked your slot <strong>${slotTitle}</strong>.</p>
        <p>From: ${new Date(startTime).toLocaleString()}</p>
        <p>To: ${new Date(endTime).toLocaleString()}</p>
        <p>Log in to your dashboard to manage this booking.</p>
      </div>
    `,
  });
};
