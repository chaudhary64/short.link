const minute = 60_000;

function byIp(req) {
  return req.ip || req.socket?.remoteAddress || "unknown";
}

function byEmail(req) {
  const value = req.body?.email;
  const email = typeof value === "string" && value.trim().toLowerCase();
  return email ? `email:${email}` : `ip:${byIp(req)}`;
}

const byAccount = (req) => req.user.id;

export const rateLimits = {
  login: { windowMs: 15 * minute, max: 10, keyFn: byIp },
  register: { windowMs: 15 * minute, max: 5, keyFn: byIp },
  forgotPassword: { windowMs: 15 * minute, max: 5, keyFn: byEmail },
  verifyEmail: { windowMs: 10 * minute, max: 8, keyFn: byEmail },
  resendCode: { windowMs: 10 * minute, max: 5, keyFn: byEmail },
  requestEmailChange: { windowMs: 15 * minute, max: 3, keyFn: byAccount },
  verifyEmailChange: { windowMs: 10 * minute, max: 8, keyFn: byAccount },
  guestLink: { windowMs: 60 * minute, max: 10, keyFn: byIp },
  checkAlias: { windowMs: minute, max: 120, keyFn: byIp },
  mcp: {
    windowMs: minute,
    max: 120,
    keyFn: (req) => req.apiKey.id,
    message: "Too many MCP requests. Slow down and try again.",
  },
};
