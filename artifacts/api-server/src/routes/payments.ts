import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, paymentsTable, studentsTable, feesTable } from "@workspace/db";
import {
  CreatePaymentBody,
  CreatePaymentParams,
  ListPaymentsParams,
  ListPaymentsQueryParams,
  UpdatePaymentBody,
  UpdatePaymentParams,
} from "@workspace/api-zod";
import { requireAuth, requireRole, getUser } from "../lib/auth";

const router: IRouter = Router();

async function enrichPayment(payment: typeof paymentsTable.$inferSelect) {
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, payment.studentId));
  const [fee] = await db.select().from(feesTable).where(eq(feesTable.id, payment.feeId));

  return {
    ...payment,
    amount: Number(payment.amount),
    studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
    feeName: fee ? fee.name : "Unknown",
    classLevel: student ? student.classLevel : "",
  };
}

router.get("/schools/:schoolId/payments", requireAuth, async (req, res): Promise<void> => {
  const params = ListPaymentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const query = ListPaymentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Validation error", message: query.error.message });
    return;
  }

  const user = getUser(req);
  if (user.role !== "super_admin" && user.schoolId !== params.data.schoolId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const conditions = [eq(paymentsTable.schoolId, params.data.schoolId)];
  if (query.data.status) conditions.push(eq(paymentsTable.status, query.data.status));
  if (query.data.studentId) conditions.push(eq(paymentsTable.studentId, query.data.studentId));
  if (query.data.month) conditions.push(eq(paymentsTable.month, query.data.month));

  const payments = await db
    .select()
    .from(paymentsTable)
    .where(and(...conditions))
    .orderBy(sql`${paymentsTable.createdAt} DESC`);

  const enriched = await Promise.all(payments.map(enrichPayment));
  res.json(enriched);
});

router.post("/schools/:schoolId/payments", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = CreatePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const parsed = CreatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [payment] = await db
    .insert(paymentsTable)
    .values({
      ...parsed.data,
      schoolId: params.data.schoolId,
      currency: parsed.data.currency ?? "XOF",
      status: parsed.data.status ?? "pending",
      paidAt: parsed.data.status === "paid" ? new Date() : null,
    })
    .returning();

  res.status(201).json({ ...payment, amount: Number(payment.amount) });
});

router.put("/schools/:schoolId/payments/:paymentId", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = UpdatePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const parsed = UpdatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === "paid" && !parsed.data.paidAt) {
    updateData.paidAt = new Date();
  }

  const [payment] = await db
    .update(paymentsTable)
    .set(updateData)
    .where(and(eq(paymentsTable.id, params.data.paymentId), eq(paymentsTable.schoolId, params.data.schoolId)))
    .returning();

  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  res.json({ ...payment, amount: Number(payment.amount) });
});

export default router;
