import { z } from "zod";
import { validateQuery } from "../../middlewares/validate.middleware.js";
import { idSchema } from "../../validations/common.validation.js";
import express from "express";
import getAnalyticsController from "./analytics.controller.js";
import authenticateMiddleware from "../../middlewares/authenticate.middleware.js";
import requireScope from "../../middlewares/requireScope.middleware.js";

const analyticsRouter = express.Router();

analyticsRouter.use(authenticateMiddleware);

analyticsRouter.get(
  "/",
  requireScope("read"),
  validateQuery(z.looseObject({ linkId: idSchema.optional() })),
  getAnalyticsController,
);

export default analyticsRouter;
