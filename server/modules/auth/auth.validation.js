import { z } from "zod";
import { validateBody } from "../../middlewares/validate.middleware.js";

// Signup stores the submitted name, while profile updates store it trimmed.
const minimumName = "Name must be at least 2 characters";
const name = z.string({ error: "Name is required" });
const signupName = name
  .min(2, minimumName)
  .pipe(z.string().refine((value) => value.trim().length >= 2, minimumName));

const emailAddress = z.string({ error: "Email is required" }).trim();
const email = emailAddress
  .min(1, "Email is required")
  .email("Invalid email address");
const otp = z
  .string({ error: "OTP is required" })
  .length(6, "OTP must be 6 characters");

// Whitespace is part of the credential, including during confirmation.
const password = z
  .string({ error: "Password is required" })
  .min(8, "Password must be at least 8 characters");
const newPassword = z
  .string({ error: "New password is required" })
  .min(8, "New password must be at least 8 characters");

export const validateSignup = validateBody(
  z.object({
    name: signupName,
    email: emailAddress.email("Invalid email address"),
    password,
    gender: z.string().nullish(),
  }),
  { includeFormErrors: true },
);

export const validateLogin = validateBody(z.object({ email, password }));

export const validateUpdateUser = validateBody(
  z.object({
    name: name
      .trim()
      .min(2, minimumName)
      .max(50, "Name must be at most 50 characters"),
  }),
);

export const validateResetPassword = validateBody(
  z
    .object({
      password,
      confirmPassword: z.string({ error: "Confirm Password is required" }),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: "Passwords do not match",
      path: ["confirmPassword"],
    }),
);

export const validateChangePassword = validateBody(
  z.object({
    currentPassword: z
      .string({ error: "Current password is required" })
      .min(1, "Current password is required"),
    newPassword,
  }),
);

export const validateSetPassword = validateBody(z.object({ newPassword }));
export const validateEmail = validateBody(z.object({ email }));
export const validateVerifyOtp = validateBody(z.object({ email, otp }));
export const validateVerifyEmailChange = validateBody(z.object({ otp }));

export const validateRequestEmailChange = validateBody(
  z.object({
    newEmail: z
      .string({ error: "New email is required" })
      .trim()
      .min(1, "New email is required")
      .email("Invalid email address"),
  }),
);
