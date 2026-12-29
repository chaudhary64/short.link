import { createUser, getUserByEmail, updateUser } from "./user.repository.js";
import { comparePassword, hashPassword } from "./hash.js";
import { sendVerificationCode } from "./verification.service.js";
import { issueSession } from "./session.service.js";
import { serializeUser } from "./user.js";

export async function signupController(req, res) {
  try {
    const { name, email, password, gender } = req.body;
    const finalGender = gender || "unknown";
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await getUserByEmail(normalizedEmail);

    if (existingUser?.is_verified) {
      return res.status(409).json({
        message: "User already exists with this email. Please log in.",
      });
    }

    const fields = {
      name,
      gender: finalGender,
      password: await hashPassword(password),
      password_changed_at: new Date(),
    };
    const user = existingUser
      ? await updateUser(existingUser.id, fields)
      : await createUser({ ...fields, email: normalizedEmail });
    await sendVerificationCode(normalizedEmail, user);
    res.status(existingUser ? 200 : 201).json({
      message: "Verification code sent. Please check your inbox.",
    });
  } catch (error) {
    if ((error.cause ?? error).code === "23505") {
      return res.status(409).json({
        message: "User already exists with this email. Please log in.",
      });
    }
    throw error;
  }
}

export async function loginController(req, res) {
  const { email, password } = req.body;

  const user = await getUserByEmail(email.trim().toLowerCase());

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (!user.password) {
    return res.status(401).json({
      message:
        "This account uses Google sign-in. Please sign in with Google instead, or set a password in your account settings.",
    });
  }

  const isPasswordValid = await comparePassword(password, user.password);

  if (!isPasswordValid) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (!user.is_verified) {
    return res.status(403).json({
      message:
        "Please verify your email before logging in. Check your inbox for the verification link.",
    });
  }

  const tokens = await issueSession(user, req, res);
  res.status(200).json({
    message: "Login successful",
    user: serializeUser(user, { includeGender: false }),
    ...tokens,
  });
}
