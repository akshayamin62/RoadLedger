import { Router } from "express";
import {
  createDriver,
  deleteDriver,
  getDriver,
  listDrivers,
  updateDriver,
} from "../controllers/driver.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { driverBodySchema, driverIdParamsSchema, driverQuerySchema } from "../validators/driver";
import { idParamsSchema } from "../validators/vehicle";

const router = Router();
router.use(requireAuth);

router.post("/", validate(driverBodySchema), createDriver);
router.get("/", validate(driverQuerySchema, "query"), listDrivers);
router.get("/:id", validate(idParamsSchema, "params"), getDriver);
router.put("/:id", validate(driverIdParamsSchema, "params"), validate(driverBodySchema), updateDriver);
router.delete("/:id", validate(driverIdParamsSchema, "params"), deleteDriver);

export default router;