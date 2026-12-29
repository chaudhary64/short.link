import { randomInt } from "node:crypto";
import { ttlSeconds, clientUrl } from "../../config/settings.js";
import { redisClient } from "../../db/index.js";
import sendEmail from "../../services/email.service.js";
import AppError from "../../shared/AppError.js";

const accountKey = (email) => `otp:${email}`;
const changeKey = (userId) => `email-change:${userId}`;

async function sendCode(key, user, email, subject, fields = {}) {
  const otp = String(randomInt(100000, 1000000));
  await redisClient.setEx(
    key,
    ttlSeconds.otp,
    JSON.stringify({ otp, userId: user.id, ...fields }),
  );
  await sendEmail({
    to: email,
    subject,
    template: "verify-account",
    data: { name: user.name, otp },
  });
}

export function sendVerificationCode(email, user) {
  return sendCode(
    accountKey(email),
    user,
    email,
    "Your short.link verification code",
  );
}

export function sendEmailChangeCode(user, newEmail) {
  return sendCode(
    changeKey(user.id),
    user,
    newEmail,
    "Verify your new email address",
    { newEmail },
  );
}

export async function resendVerificationCode(email, user) {
  const key = accountKey(email);
  const previous = await redisClient.get(key);
  try {
    await sendVerificationCode(email, user);
  } catch (error) {
    if (previous) await redisClient.setEx(key, ttlSeconds.otp, previous);
    else await redisClient.del(key);
    throw error;
  }
}

// Each attempt consumes the code, even when the submitted value is wrong.
async function consumeCode(key, otp, expiredMessage) {
  const raw = await redisClient.getDel(key);
  if (!raw) throw new AppError(400, expiredMessage);
  const record = JSON.parse(raw);
  if (otp !== record.otp)
    throw new AppError(400, "Incorrect OTP. Please request a new code.");
  return record;
}

export async function verifyAccountCode(email, otp) {
  const record = await consumeCode(
    accountKey(email),
    otp,
    "OTP has expired or is invalid. Please sign up again.",
  );
  return Number(record.userId);
}

export async function verifyEmailChangeCode(userId, otp) {
  const record = await consumeCode(
    changeKey(userId),
    otp,
    "OTP has expired or is invalid. Please request a new code.",
  );
  if (Number(record.userId) !== userId)
    throw new AppError(400, "Invalid request");
  return record.newEmail;
}

export function sendWelcomeEmail(user) {
  sendEmail({
    to: user.email,
    subject: "Welcome to short.link",
    template: "welcome",
    data: { name: user.name, actionUrl: `${clientUrl}/dashboard` },
  }).catch((err) => console.error("[Welcome Email Error]:", err));
}
