import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, schoolsTable, studentsTable, paymentsTable } from "@workspace/db";
import { requireAuth, requireRole } from "../lib/auth";

const router: IRouter = Router();

router.get("/admin/platform-analytics", requireAuth, requireRole("super_admin"), async (_req, res): Promise<void> => {
  const schools = await db.select().from(schoolsTable).orderBy(schoolsTable.name);

  const schoolsWithAnalytics = await Promise.all(
    schools.map(async (school) => {
      const [{ studentCount }] = await db
        .select({ studentCount: sql<number>`count(*)::int` })
        .from(studentsTable)
        .where(eq(studentsTable.schoolId, school.id));

      const [{ activeStudents }] = await db
        .select({ activeStudents: sql<number>`count(*)::int` })
        .from(studentsTable)
        .where(eq(studentsTable.schoolId, school.id));

      const allPayments = await db
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.schoolId, school.id));

      const totalRevenue = allPayments
        .filter((p) => p.status === "paid")
        .reduce((sum, p) => sum + Number(p.amount), 0);

      const unpaidAmount = allPayments
        .filter((p) => p.status !== "paid" && p.status !== "cancelled")
        .reduce((sum, p) => sum + Number(p.amount), 0);

      const paidCount = allPayments.filter((p) => p.status === "paid").length;
      const total = allPayments.length;
      const collectionRate = total > 0 ? Math.round((paidCount / total) * 100) : 0;

      return {
        ...school,
        studentCount: studentCount ?? 0,
        activeStudents: activeStudents ?? 0,
        totalRevenue,
        unpaidAmount,
        collectionRate,
      };
    }),
  );

  const totalSchools = schools.length;
  const totalStudents = schoolsWithAnalytics.reduce((s, sc) => s + sc.studentCount, 0);
  const totalRevenue = schoolsWithAnalytics.reduce((s, sc) => s + sc.totalRevenue, 0);
  const totalUnpaid = schoolsWithAnalytics.reduce((s, sc) => s + sc.unpaidAmount, 0);
  const avgCollectionRate =
    totalSchools > 0
      ? Math.round(schoolsWithAnalytics.reduce((s, sc) => s + sc.collectionRate, 0) / totalSchools)
      : 0;

  res.json({
    totalSchools,
    totalStudents,
    totalRevenue,
    totalUnpaid,
    avgCollectionRate,
    schools: schoolsWithAnalytics,
  });
});

export default router;
