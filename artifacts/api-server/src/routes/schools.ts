import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, schoolsTable, studentsTable } from "@workspace/db";
import { CreateSchoolBody, GetSchoolParams, UpdateSchoolBody, UpdateSchoolParams } from "@workspace/api-zod";
import { requireAuth, requireRole, getUser } from "../lib/auth";

const router: IRouter = Router();

router.get("/schools", requireAuth, requireRole("super_admin"), async (_req, res): Promise<void> => {
  const schools = await db.select().from(schoolsTable).orderBy(schoolsTable.name);

  const schoolsWithCount = await Promise.all(
    schools.map(async (school) => {
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(studentsTable)
        .where(eq(studentsTable.schoolId, school.id));
      return { ...school, studentCount: count ?? 0 };
    }),
  );

  res.json(schoolsWithCount);
});

router.post("/schools", requireAuth, requireRole("super_admin"), async (req, res): Promise<void> => {
  const parsed = CreateSchoolBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [school] = await db.insert(schoolsTable).values(parsed.data).returning();
  const studentCount = 0;
  res.status(201).json({ ...school, studentCount });
});

router.get("/schools/:schoolId", requireAuth, async (req, res): Promise<void> => {
  const params = GetSchoolParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const user = getUser(req);
  if (user.role !== "super_admin" && user.schoolId !== params.data.schoolId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, params.data.schoolId));
  if (!school) {
    res.status(404).json({ error: "School not found" });
    return;
  }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(studentsTable)
    .where(eq(studentsTable.schoolId, school.id));

  res.json({ ...school, studentCount: count ?? 0 });
});

router.put("/schools/:schoolId", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = UpdateSchoolParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const parsed = UpdateSchoolBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const [school] = await db
    .update(schoolsTable)
    .set(parsed.data)
    .where(eq(schoolsTable.id, params.data.schoolId))
    .returning();

  if (!school) {
    res.status(404).json({ error: "School not found" });
    return;
  }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(studentsTable)
    .where(eq(studentsTable.schoolId, school.id));

  res.json({ ...school, studentCount: count ?? 0 });
});

export default router;
