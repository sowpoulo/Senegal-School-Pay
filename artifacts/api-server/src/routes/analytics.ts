import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, studentsTable, paymentsTable } from "@workspace/db";
import {
  GetSchoolAnalyticsParams,
  GetSchoolAnalyticsQueryParams,
  GetMonthlyRevenueParams,
  GetMonthlyRevenueQueryParams,
} from "@workspace/api-zod";
import { requireAuth, getUser } from "../lib/auth";

const router: IRouter = Router();

router.get("/schools/:schoolId/analytics", requireAuth, async (req, res): Promise<void> => {
  const params = GetSchoolAnalyticsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const query = GetSchoolAnalyticsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Validation error", message: query.error.message });
    return;
  }

  const user = getUser(req);
  if (user.role !== "super_admin" && user.schoolId !== params.data.schoolId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const schoolId = params.data.schoolId;

  const [{ totalStudents }] = await db
    .select({ totalStudents: sql<number>`count(*)::int` })
    .from(studentsTable)
    .where(eq(studentsTable.schoolId, schoolId));

  const [{ activeStudents }] = await db
    .select({ activeStudents: sql<number>`count(*)::int` })
    .from(studentsTable)
    .where(and(eq(studentsTable.schoolId, schoolId), eq(studentsTable.status, "active")));

  const allPayments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.schoolId, schoolId));

  const totalRevenue = allPayments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const unpaidAmount = allPayments
    .filter((p) => p.status !== "paid" && p.status !== "cancelled")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const paidCount = allPayments.filter((p) => p.status === "paid").length;
  const unpaidCount = allPayments.filter((p) => p.status === "pending").length;
  const totalPayments = allPayments.length;
  const collectionRate = totalPayments > 0 ? Math.round((paidCount / totalPayments) * 100) : 0;

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthlyPayments = allPayments.filter(
    (p) => p.status === "paid" && (p.month === currentMonth || (p.paidAt && p.paidAt.toISOString().slice(0, 7) === currentMonth)),
  );
  const monthlyRevenue = monthlyPayments.reduce((sum, p) => sum + Number(p.amount), 0);

  const recentPayments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.schoolId, schoolId))
    .orderBy(sql`${paymentsTable.createdAt} DESC`)
    .limit(10);

  const { studentsTable: st, feesTable } = await import("@workspace/db");
  const enrichedRecent = await Promise.all(
    recentPayments.map(async (payment) => {
      const [student] = await db.select().from(st).where(eq(st.id, payment.studentId));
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

  const partialCount = 0;

  res.json({
    totalStudents: totalStudents ?? 0,
    activeStudents: activeStudents ?? 0,
    totalRevenue,
    unpaidAmount,
    collectionRate,
    paidCount,
    unpaidCount,
    partialCount,
    monthlyRevenue,
    recentPayments: enrichedRecent,
  });
});

router.get("/schools/:schoolId/analytics/monthly", requireAuth, async (req, res): Promise<void> => {
  const params = GetMonthlyRevenueParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const query = GetMonthlyRevenueQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Validation error", message: query.error.message });
    return;
  }

  const user = getUser(req);
  if (user.role !== "super_admin" && user.schoolId !== params.data.schoolId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const year = query.data.year ?? new Date().getFullYear();

  const paidPayments = await db
    .select()
    .from(paymentsTable)
    .where(and(eq(paymentsTable.schoolId, params.data.schoolId), eq(paymentsTable.status, "paid")));

  const monthNames = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
  const monthlyData = monthNames.map((month, i) => {
    const monthKey = `${year}-${String(i + 1).padStart(2, "0")}`;
    const monthPayments = paidPayments.filter(
      (p) => p.month === monthKey || (p.paidAt && p.paidAt.getFullYear() === year && p.paidAt.getMonth() === i),
    );
    return {
      month,
      year,
      revenue: monthPayments.reduce((sum, p) => sum + Number(p.amount), 0),
      payments: monthPayments.length,
    };
  });

  res.json(monthlyData);
});

export default router;
