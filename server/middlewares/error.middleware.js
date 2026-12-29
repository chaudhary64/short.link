import AppError from "../shared/AppError.js";

export default function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    return res.status(error.status).json({ message: error.message });
  }

  // Preserve Express's existing responses for malformed requests.
  if (!req.route && error.status >= 400 && error.status < 500) {
    return next(error);
  }

  console.error(req.method, req.route?.path, error);
  res.status(500).json({ message: "Internal server error" });
}
