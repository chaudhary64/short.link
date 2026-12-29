import { ttlSeconds, getServerUrl, clientUrl } from "../../config/settings.js";
import { redisClient } from "../../db/index.js";
import sendEmail from "../../services/email.service.js";
import { generateResetToken } from "./tokens.js";
import {
  getUserById,
  getUserByEmail,
  updateUser,
  resetPassword,
} from "./user.repository.js";
import { comparePassword, hashPassword } from "./hash.js";
import { deleteSessionsByUserId } from "./session.repository.js";
import { issueSession } from "./session.service.js";

async function replacePassword(user, password, req, res) {
  await updateUser(user.id, {
    password: await hashPassword(password),
    password_changed_at: new Date(),
  });
  await deleteSessionsByUserId(user.id);
  return issueSession(user, req, res);
}

export async function changePasswordController(req, res) {
  const userId = req.user.id;
  const { currentPassword, newPassword } = req.body;

  const user = await getUserById(userId);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (!user.password) {
    return res.status(400).json({
      message:
        "Your account uses Google sign-in. Password changes are not available.",
    });
  }

  const isMatch = await comparePassword(currentPassword, user.password);
  if (!isMatch) {
    return res.status(400).json({ message: "Current password is incorrect" });
  }

  const tokens = await replacePassword(user, newPassword, req, res);
  res.status(200).json({ message: "Password changed successfully", ...tokens });
}

export async function setPasswordController(req, res) {
  const userId = req.user.id;
  const { newPassword } = req.body;

  const user = await getUserById(userId);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (user.password) {
    return res.status(400).json({
      message:
        "You already have a password. Use the change password option instead.",
    });
  }

  const tokens = await replacePassword(user, newPassword, req, res);
  res.status(200).json({ message: "Password set successfully", ...tokens });
}

export async function forgotPasswordController(req, res) {
  const { email } = req.body;

  const user = await getUserByEmail(email);
  if (!user) {
    return res.status(200).json({
      message: "If an account exists, a reset email has been sent.",
    });
  }

  const resetToken = generateResetToken(user);
  await redisClient.setEx(
    `reset_token:${resetToken}`,
    ttlSeconds.resetRecord,
    user.id.toString(),
  );

  await sendEmail({
    to: user.email,
    subject: "Reset your short.link password",
    template: "reset-password",
    data: {
      name: user.name,
      resetUrl: `${getServerUrl()}/api/auth/reset-password/${resetToken}`,
    },
  });

  res
    .status(200)
    .json({ message: "If an account exists, a reset email has been sent." });
}

export async function renderResetPasswordController(req, res) {
  try {
    const { token } = req.params;

    const userId = await redisClient.get(`reset_token:${token}`);

    res.set("Cache-Control", "no-store");
    res.status(userId ? 200 : 400).render("forgot-password", {
      token: userId ? token : null,
      clientUrl: clientUrl?.replace(/\/+$/, "") || "",
    });
  } catch (err) {
    console.error("Redis Error:", err);
    res.status(500).send("Internal server error.");
  }
}

export async function updatePasswordController(req, res) {
  const { token } = req.params;
  const { password } = req.body;

  const userId = await redisClient.get(`reset_token:${token}`);

  if (!userId) {
    // An open form may expire before submission. Show the same recovery page as GET.
    if (req.is("application/x-www-form-urlencoded") && req.accepts("html")) {
      return res.redirect(
        303,
        `/api/auth/reset-password/${encodeURIComponent(token)}`,
      );
    }
    return res.status(400).json({
      message: "Invalid or expired reset token. Please request a new one.",
    });
  }

  const hashedPassword = await hashPassword(password);

  const user = await resetPassword(Number(userId), hashedPassword);

  await redisClient.del(`reset_token:${token}`);

  await deleteSessionsByUserId(Number(userId));

  await issueSession(user, req, res);
  res.redirect(`${clientUrl || "/"}/`);
}
