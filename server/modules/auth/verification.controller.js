import {
  getUserById,
  getUserByEmail,
  updateUser,
  verifyUser,
} from "./user.repository.js";
import {
  resendVerificationCode,
  sendEmailChangeCode,
  verifyAccountCode,
  verifyEmailChangeCode,
  sendWelcomeEmail,
} from "./verification.service.js";
import { issueSession } from "./session.service.js";
import { serializeUser } from "./user.js";

export async function verifyAccountController(req, res) {
  const { email, otp } = req.body;

  const userId = await verifyAccountCode(email.toLowerCase(), otp);
  const user = await verifyUser(userId);
  const { accessToken } = await issueSession(user, req, res);
  sendWelcomeEmail(user);
  res.status(200).json({
    message: "Account verified successfully",
    accessToken,
    user: serializeUser(user),
  });
}

export async function resendCodeController(req, res) {
  const email = req.body.email.trim().toLowerCase();

  const user = await getUserByEmail(email);

  if (!user) {
    return res.status(200).json({
      message: "If an account exists, a verification code has been sent.",
    });
  }

  if (user.is_verified) {
    return res.status(400).json({
      message: "This account is already verified. Please log in.",
    });
  }

  await resendVerificationCode(email, user);

  res.status(200).json({
    message: "Verification code sent. Please check your inbox.",
  });
}

export async function requestEmailChangeController(req, res) {
  const userId = req.user.id;
  const { newEmail } = req.body;

  const normalizedEmail = newEmail.trim().toLowerCase();

  const user = await getUserById(userId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (user.email.toLowerCase() === normalizedEmail) {
    return res
      .status(400)
      .json({ message: "New email must be different from current email" });
  }

  const existingUser = await getUserByEmail(normalizedEmail);
  if (existingUser) {
    return res.status(409).json({ message: "Email is already in use" });
  }

  await sendEmailChangeCode(user, normalizedEmail);

  res.status(200).json({
    message: "Verification code sent to your new email address",
  });
}

export async function verifyEmailChangeController(req, res) {
  const userId = req.user.id;
  const { otp } = req.body;

  const newEmail = await verifyEmailChangeCode(userId, otp);
  const updatedUser = await updateUser(userId, { email: newEmail });
  if (!updatedUser) {
    return res.status(404).json({ message: "User not found" });
  }

  res.status(200).json({
    message: "Email updated successfully",
    user: serializeUser(updatedUser),
  });
}
