import "dotenv/config";

const env = process.env;
export const port = env.PORT || 3000;
export const databaseUrl = env.DATABASE_URL;
export const getServerUrl = () => env.SERVER_URL;
const clientUrls = env.CLIENT_URL?.split(",").map((url) => url.trim());
export const clientUrl = clientUrls?.[0];
export const allowedOrigins = env.CLIENT_URL
  ? clientUrls.map((url) => url.replace(/\/$/, ""))
  : [];

export const redisOptions = {
  disableOfflineQueue: true,
  username: env.REDIS_USERNAME,
  password: env.REDIS_PASSWORD,
  socket: {
    host: env.REDIS_HOST,
    port: Number(env.REDIS_PORT) || undefined,
  },
};

export function getSmtpOptions() {
  const required = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD"];
  const missing = required.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(
      `Mailer configuration error: missing required environment variables: ${missing.join(", ")}. ` +
        "Email functionality will not work until these are set.",
    );
  }

  return {
    host: env.SMTP_HOST,
    port: Number(env.SMTP_PORT),
    secure: env.SMTP_SECURE === "true",
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
  };
}

export const smtpFrom = env.SMTP_FROM_EMAIL;

export const tokenSecrets = {
  access: env.ACCESS_TOKEN_SECRET,
  refresh: env.REFRESH_TOKEN_SECRET,
  reset: env.RESET_PASSWORD_TOKEN_SECRET,
};
export const visitorSalt = env.VISITOR_HASH_SALT || "short-link-visitor-salt";

const size = parseInt(env.NANOID_SIZE, 10);
export const permanentCodeLength = size > 0 ? Math.min(size, 21) : 21;
export const guestCodeLength = size > 0 ? permanentCodeLength : 8;

const day = 24 * 60 * 60;
export const ttlSeconds = {
  access: 15 * 60,
  refresh: 7 * day,
  resetToken: 15 * 60,
  resetRecord: 10 * 60,
  otp: 10 * 60,
  guest: day,
  linkCache: env.REDIS_TTL ? parseInt(env.REDIS_TTL) : day,
  clickDedupe: 3,
};
export const reuseGraceMs = 60_000;
