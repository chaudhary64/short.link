import { createGuestLinkController, convertGuestLinkController } from "./guest.controller.js";
import {
  getLinkController,
  postLinkController,
  removeLinkController,
  editLinkController,
  updateLinkStatusController,
  checkAliasController,
} from "./links.controller.js";
import { rateLimits } from "../../config/rateLimits.js";
import express from "express";
import authenticateMiddleware from "../../middlewares/authenticate.middleware.js";
import {
  validateLink,
  validateGuestLink,
  rejectSelfUrl,
  validateUpdateStatus,
  validateConvertGuest,
  validateCheckAlias,
} from "./links.validation.js";
import { validateId } from "../../validations/common.validation.js";
import rateLimit from "../../middlewares/rateLimit.middleware.js";
import requireScope from "../../middlewares/requireScope.middleware.js";

const linkRouter = express.Router();

linkRouter.post(
  "/guest",
  rateLimit(rateLimits.guestLink),
  validateGuestLink,
  rejectSelfUrl,
  createGuestLinkController,
);

linkRouter.use(authenticateMiddleware);

linkRouter.get("/", requireScope("read"), getLinkController);
linkRouter.get(
  "/check-alias",
  requireScope("read"),
  rateLimit(rateLimits.checkAlias),
  validateCheckAlias,
  checkAliasController,
);
linkRouter.post(
  "/",
  requireScope("write"),
  validateLink,
  rejectSelfUrl,
  postLinkController,
);
linkRouter.put(
  "/:id",
  requireScope("write"),
  validateLink,
  rejectSelfUrl,
  validateId,
  editLinkController,
);
linkRouter.patch(
  "/:id/status",
  requireScope("write"),
  validateUpdateStatus,
  validateId,
  updateLinkStatusController,
);
linkRouter.delete(
  "/:id",
  requireScope("write"),
  validateId,
  removeLinkController,
);

linkRouter.post(
  "/convert-guest",
  requireScope("write"),
  validateConvertGuest,
  convertGuestLinkController,
);

export default linkRouter;
