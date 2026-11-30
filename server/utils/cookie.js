const isProduction = process.env.NODE_ENV === "production";

export const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  // The SPA is on Vercel and the API on the VPS, so this cookie is third-party
  // there. Partitioned lets Chrome and Firefox keep it per top-level site;
  // without it the session is dropped on reload and /api/auth/refresh 401s.
  partitioned: isProduction,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};
