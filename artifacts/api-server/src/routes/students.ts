import { Router, type IRouter } from "express";
import { eq, and, ilike, sql } from "drizzle-orm";
import { db, studentsTable, paymentsTable, feesTable } from "@workspace/db";
import {
  CreateStudentBody,
  CreateStudentParams,
  GetStudentParams,
  UpdateStudentBody,
  UpdateStudentParams,
  DeleteStudentParams,
  ListStudentsParams,
  ListStudentsQueryParams,
} from "@workspace/api-zod";
import { requireAuth, requireRole, getUser } from "../lib/auth";

const router: IRouter = Router();

function checkSchoolAccess(userSchoolId: number | null, userRole: string, schoolId: number): boolean {
  if (userRole === "super_admin") return true;
  if (userRole === "school_admin" && userSchoolId === schoolId) return true;
  if (userRole === "parent" && userSchoolId === schoolId) return true;
  return false;
}

async function getStudentWithFees(studentId: number) {
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));
  if (!student) return null;

  const allPayments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.studentId, studentId));

  const totalOwed = allPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  const totalPaid = allPayments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const balance = totalOwed - totalPaid;

  let paymentStatus: "paid" | "partial" | "unpaid" = "unpaid";
  if (totalOwed === 0 || totalPaid >= totalOwed) paymentStatus = "paid";
  else if (totalPaid > 0) paymentStatus = "partial";

  const fees = await db.select().from(feesTable).where(eq(feesTable.schoolId, student.schoolId));

  const recentPayments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.studentId, studentId))
    .orderBy(sql`${paymentsTable.createdAt} DESC`)
    .limit(10);

  return {
    ...student,
    totalOwed,
    totalPaid,
    balance,
    paymentStatus,
    fees: fees.map((f) => ({ ...f, amount: Number(f.amount) })),
    recentPayments: recentPayments.map((p) => ({ ...p, amount: Number(p.amount) })),
  };
}

router.get("/schools/:schoolId/students", requireAuth, async (req, res): Promise<void> => {
  const params = ListStudentsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }
  const query = ListStudentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Validation error", message: query.error.message });
    return;
  }

  const user = getUser(req);
  if (!checkSchoolAccess(user.schoolId, user.role, params.data.schoolId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const conditions = [eq(studentsTable.schoolId, params.data.schoolId)];
  if (query.data.status) conditions.push(eq(studentsTable.status, query.data.status));
  if (query.data.classLevel) conditions.push(eq(studentsTable.classLevel, query.data.classLevel));
  if (query.data.search) {
    conditions.push(
      sql`(${studentsTable.firstName} || ' ' || ${studentsTable.lastName}) ILIKE ${`%${query.data.search}%`}`,
    );
  }

  const students = await db
    .select()
    .from(studentsTable)
    .where(and(...conditions))
    .orderBy(studentsTable.lastName, studentsTable.firstName);

  const studentsWithFees = await Promise.all(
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

      return { ...s, totalOwed, totalPaid, balance, paymentStatus };
    }),
  );

  res.json(studentsWithFees);
});

router.post("/schools/:schoolId/students", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = CreateStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const user = getUser(req);
  if (!checkSchoolAccess(user.schoolId, user.role, params.data.schoolId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [student] = await db
    .insert(studentsTable)
    .values({ ...parsed.data, schoolId: params.data.schoolId })
    .returning();

  res.status(201).json(student);
});

router.get("/schools/:schoolId/students/:studentId", requireAuth, async (req, res): Promise<void> => {
  const params = GetStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const user = getUser(req);
  if (!checkSchoolAccess(user.schoolId, user.role, params.data.schoolId)) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const studentData = await getStudentWithFees(params.data.studentId);
  if (!studentData) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  res.json(studentData);
});

router.put("/schools/:schoolId/students/:studentId", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = UpdateStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const parsed = UpdateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [student] = await db
    .update(studentsTable)
    .set(parsed.data)
    .where(and(eq(studentsTable.id, params.data.studentId), eq(studentsTable.schoolId, params.data.schoolId)))
    .returning();

  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  res.json(student);
});

router.delete("/schools/:schoolId/students/:studentId", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = DeleteStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const [student] = await db
    .delete(studentsTable)
    .where(and(eq(studentsTable.id, params.data.studentId), eq(studentsTable.schoolId, params.data.schoolId)))
    .returning();

  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  res.json({ success: true, message: "Student deleted" });
});

export default router;
