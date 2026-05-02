import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, feesTable } from "@workspace/db";
import {
  CreateFeeBody,
  CreateFeeParams,
  ListFeesParams,
  UpdateFeeBody,
  UpdateFeeParams,
  DeleteFeeParams,
} from "@workspace/api-zod";
import { requireAuth, requireRole, getUser } from "../lib/auth";

const router: IRouter = Router();

router.get("/schools/:schoolId/fees", requireAuth, async (req, res): Promise<void> => {
  const params = ListFeesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const user = getUser(req);
  if (user.role !== "super_admin" && user.schoolId !== params.data.schoolId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const fees = await db
    .select()
    .from(feesTable)
    .where(eq(feesTable.schoolId, params.data.schoolId))
    .orderBy(feesTable.type, feesTable.name);

  res.json(fees.map((f) => ({ ...f, amount: Number(f.amount) })));
});

router.post("/schools/:schoolId/fees", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = CreateFeeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const parsed = CreateFeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [fee] = await db
    .insert(feesTable)
    .values({
      ...parsed.data,
      schoolId: params.data.schoolId,
      currency: parsed.data.currency ?? "XOF",
      isActive: parsed.data.isActive ?? true,
    })
    .returning();

  res.status(201).json({ ...fee, amount: Number(fee.amount) });
});

router.put("/schools/:schoolId/fees/:feeId", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = UpdateFeeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const parsed = UpdateFeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [fee] = await db
    .update(feesTable)
    .set(parsed.data)
    .where(and(eq(feesTable.id, params.data.feeId), eq(feesTable.schoolId, params.data.schoolId)))
    .returning();

  if (!fee) {
    res.status(404).json({ error: "Fee not found" });
    return;
  }

  res.json({ ...fee, amount: Number(fee.amount) });
});

router.delete("/schools/:schoolId/fees/:feeId", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = DeleteFeeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const [fee] = await db
    .delete(feesTable)
    .where(and(eq(feesTable.id, params.data.feeId), eq(feesTable.schoolId, params.data.schoolId)))
    .returning();

  if (!fee) {
    res.status(404).json({ error: "Fee not found" });
    return;
  }

  res.json({ success: true, message: "Fee deleted" });
});

export default router;
