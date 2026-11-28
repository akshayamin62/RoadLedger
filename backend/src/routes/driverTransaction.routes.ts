import { Router } from "express";
import {
  createDriverTransaction,
  deleteDriverTransaction,
  getDriverTransaction,
  listDriverTransactions,
  updateDriverTransaction,
} from "../controllers/driverTransaction.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  driverTransactionBodySchema,
  driverTransactionIdParamsSchema,
  driverTransactionQuerySchema,
} from "../validators/driverTransaction";

const router = Router();
router.use(requireAuth);

router.post("/", validate(driverTransactionBodySchema), createDriverTransaction);
router.get("/", validate(driverTransactionQuerySchema, "query"), listDriverTransactions);
router.get("/:id", validate(driverTransactionIdParamsSchema, "params"), getDriverTransaction);
router.put(
  "/:id",
  validate(driverTransactionIdParamsSchema, "params"),
  validate(driverTransactionBodySchema),
  updateDriverTransaction,
);
router.delete("/:id", validate(driverTransactionIdParamsSchema, "params"), deleteDriverTransaction);

export default router;