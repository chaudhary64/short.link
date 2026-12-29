import {
  logoutController,
  refreshController,
  getSessionsController,
  revokeSessionController,
  revokeAllSessionsController,
} from "./sessions.controller.js";
import {
  updateInfoController,
  deleteUserController,
} from "./account.controller.js";
import {
  verifyAccountController,
  resendCodeController,
  requestEmailChangeController,
  verifyEmailChangeController,
} from "./verification.controller.js";
import { googleController, linkGoogleController } from "./google.controller.js";
import {
  forgotPasswordController,
  renderResetPasswordController,
  updatePasswordController,
  changePasswordController,
  setPasswordController,
} from "./password.controller.js";
import { loginController, signupController } from "./signIn.controller.js";
import { rateLimits } from "../../config/rateLimits.js";
import express from "express";

import authenticateMiddleware from "../../middlewares/authenticate.middleware.js";
import {
  validateSignup,
  validateLogin,
  validateUpdateUser,
  validateResetPassword,
  validateEmail,
  validateRequestEmailChange,
  validateVerifyEmailChange,
  validateVerifyOtp,
  validateChangePassword,
  validateSetPassword,
} from "./auth.validation.js";

import rateLimit from "../../middlewares/rateLimit.middleware.js";
import rejectApiKey from "../../middlewares/rejectApiKey.middleware.js";

const authRouter = express.Router();

// Every protected route below is the account acting as itself, so it takes a
// browser session and refuses API keys outright.
const authenticateSession = [authenticateMiddleware, rejectApiKey];

authRouter.post(
  "/register",
  rateLimit(rateLimits.register),
  validateSignup,
  signupController,
);
authRouter.post(
  "/login",
  rateLimit(rateLimits.login),
  validateLogin,
  loginController,
);

authRouter.post(
  "/forgot-password",
  rateLimit(rateLimits.forgotPassword),
  validateEmail,
  forgotPasswordController,
);

authRouter.get("/reset-password/:token", renderResetPasswordController);

authRouter.post(
  "/reset-password/:token",
  validateResetPassword,
  updatePasswordController,
);
authRouter.post("/google", googleController);
authRouter.post("/logout", logoutController);
authRouter.get("/refresh", refreshController);

authRouter.post(
  "/verify-email",
  rateLimit(rateLimits.verifyEmail),
  validateVerifyOtp,
  verifyAccountController,
);
authRouter.post(
  "/resend-code",
  rateLimit(rateLimits.resendCode),
  validateEmail,
  resendCodeController,
);

authRouter.put(
  "/me",
  authenticateSession,
  validateUpdateUser,
  updateInfoController,
);

authRouter.put(
  "/change-password",
  authenticateSession,
  validateChangePassword,
  changePasswordController,
);

authRouter.put(
  "/set-password",
  authenticateSession,
  validateSetPassword,
  setPasswordController,
);

authRouter.post("/link-google", authenticateSession, linkGoogleController);

authRouter.put(
  "/request-email-change",
  authenticateSession,
  rateLimit(rateLimits.requestEmailChange),
  validateRequestEmailChange,
  requestEmailChangeController,
);

authRouter.put(
  "/verify-email-change",
  authenticateSession,
  rateLimit(rateLimits.verifyEmailChange),
  validateVerifyEmailChange,
  verifyEmailChangeController,
);

authRouter.delete("/me", authenticateSession, deleteUserController);

authRouter.get("/sessions", authenticateSession, getSessionsController);
authRouter.delete(
  "/sessions/:id",
  authenticateSession,
  revokeSessionController,
);
authRouter.delete(
  "/sessions",
  authenticateSession,
  revokeAllSessionsController,
);

export default authRouter;
