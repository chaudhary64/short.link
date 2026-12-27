import { redisClient } from "../../db/index.js";
import {
  resetPassword,
  getUserById,
} from "../../repositories/user.repository.js";
import { hashPassword } from "../../utils/hash.js";
import issueSessionTokens from "../../services/token.service.js";
import { deleteSessionsByUserId } from "../../repositories/session.repository.js";
import { cookieOptions } from "../../utils/cookie.js";
const updatePasswordController = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const userId = await redisClient.get(`reset_token:${token}`);

    if (!userId) {
      // An open form may expire before submission. Show the same recovery page as GET.
      if (req.is("application/x-www-form-urlencoded") && req.accepts("html")) {
        return res.redirect(303, `/api/auth/reset-password/${encodeURIComponent(token)}`);
      }
      return res.status(400).json({
        message: "Invalid or expired reset token. Please request a new one.",
      });
    }

    const hashedPassword = await hashPassword(password);

    await resetPassword(Number(userId), hashedPassword);

    await redisClient.del(`reset_token:${token}`);

    await deleteSessionsByUserId(Number(userId));

    const user = await getUserById(Number(userId));
    const { refreshToken, accessToken } = await issueSessionTokens(user, req);

    const clientUrl = process.env.CLIENT_URL?.split(",")[0]?.trim() || "/";

    res
      .cookie("refresh_token", refreshToken, cookieOptions)
      .redirect(`${clientUrl}/`);
  } catch (error) {
    console.error("Error updating password:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export default updatePasswordController;
