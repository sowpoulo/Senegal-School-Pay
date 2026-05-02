import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, studentsTable, paymentsTable, feesTable, usersTable } from "@workspace/db";
import { InitiatePaymentBody } from "@workspace/api-zod";
import { requireAuth, requireRole, getUser } from "../lib/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

async function getParentStudents(parentEmail: string) {
  const students = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.parentEmail, parentEmail));

  return Promise.all(
    students.map(async (s) => {
      const allPayments = await db
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.studentId, s.id));

      const totalOwed = allPayments.reduce((sum, p) => sum + Number(p.amount), 0);
      const totalPaid = allPayments
        .filter((p) => p.status === "paid")
        .reduce((sum, p) => sum + Number(p.amount), 0);
      const balance = totalOwed - totalPaid;

      let paymentStatus: "paid" | "partial" | "unpaid" = "unpaid";
      if (totalOwed === 0 || totalPaid >= totalOwed) paymentStatus = "paid";
      else if (totalPaid > 0) paymentStatus = "partial";

      const fees = await db.select().from(feesTable).where(eq(feesTable.schoolId, s.schoolId));
      const recentPayments = await db
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.studentId, s.id))
        .orderBy(sql`${paymentsTable.createdAt} DESC`)
        .limit(10);

      return {
        ...s,
        totalOwed,
        totalPaid,
        balance,
        paymentStatus,
        fees: fees.map((f) => ({ ...f, amount: Number(f.amount) })),
        recentPayments: recentPayments.map((p) => ({ ...p, amount: Number(p.amount) })),
      };
    }),
  );
}

router.get("/parent/students", requireAuth, requireRole("parent"), async (req, res): Promise<void> => {
  const user = getUser(req);
  const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.userId));

  if (!dbUser) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const students = await getParentStudents(dbUser.email);
  res.json(students);
});

router.get("/parent/payments", requireAuth, requireRole("parent"), async (req, res): Promise<void> => {
  const user = getUser(req);
  const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.userId));
  if (!dbUser) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const students = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.parentEmail, dbUser.email));

  if (students.length === 0) {
    res.json([]);
    return;
  }

  const studentIds = students.map((s) => s.id);
  const allPayments = await db
    .select()
    .from(paymentsTable)
    .where(sql`${paymentsTable.studentId} = ANY(${studentIds})`)
    .orderBy(sql`${paymentsTable.createdAt} DESC`);

  const enriched = await Promise.all(
    allPayments.map(async (payment) => {
      const student = students.find((s) => s.id === payment.studentId);
      const [fee] = await db.select().from(feesTable).where(eq(feesTable.id, payment.feeId));
      return {
        ...payment,
        amount: Number(payment.amount),
        studentName: student ? `${student.firstName} ${student.lastName}` : "Unknown",
        feeName: fee ? fee.name : "Unknown",
        classLevel: student ? student.classLevel : "",
      };
    }),
  );

  res.json(enriched);
});

router.post("/parent/payments/initiate", requireAuth, requireRole("parent"), async (req, res): Promise<void> => {
  const parsed = InitiatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [payment] = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.id, parsed.data.paymentId));

  if (!payment) {
    res.status(404).json({ error: "Payment not found" });
    return;
  }

  const transactionId = `SP-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  logger.info(
    {
      paymentId: parsed.data.paymentId,
      method: parsed.data.method,
      phone: parsed.data.phoneNumber,
      transactionId,
      amount: Number(payment.amount),
    },
    `[MOCK PAYMENT] Initiating ${parsed.data.method} payment`,
  );

  await db
    .update(paymentsTable)
    .set({
      status: "paid",
      method: parsed.data.method,
      referenceNumber: transactionId,
      paidAt: new Date(),
    })
    .where(eq(paymentsTable.id, parsed.data.paymentId));

  const methodName = parsed.data.method === "wave" ? "Wave" : "Orange Money";

  res.json({
    success: true,
    transactionId,
    redirectUrl: null,
    message: `Paiement ${methodName} simulé avec succès. Transaction ID: ${transactionId}`,
  });
});

export default router;
