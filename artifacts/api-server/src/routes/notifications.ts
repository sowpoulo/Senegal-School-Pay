import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, studentsTable } from "@workspace/db";
import { SendPaymentReminderBody, SendPaymentReminderParams } from "@workspace/api-zod";
import { requireAuth, requireRole, getUser } from "../lib/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const REMINDER_MESSAGES = {
  payment_due: (studentName: string, schoolName: string) =>
    `Bonjour, nous vous rappelons que les frais de scolarité de ${studentName} à ${schoolName} sont dus. Veuillez effectuer le paiement dès que possible. Merci.`,
  payment_overdue: (studentName: string, schoolName: string) =>
    `URGENT: Les frais de scolarité de ${studentName} à ${schoolName} sont en retard. Veuillez régulariser votre situation immédiatement. Merci.`,
  payment_received: (studentName: string, _schoolName: string) =>
    `Merci! Nous confirmons la réception de votre paiement pour ${studentName}. Votre reçu est disponible dans votre espace parent.`,
};

router.post("/schools/:schoolId/notifications/send", requireAuth, requireRole("super_admin", "school_admin"), async (req, res): Promise<void> => {
  const params = SendPaymentReminderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Validation error", message: params.error.message });
    return;
  }

  const parsed = SendPaymentReminderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const user = getUser(req);
  if (user.role !== "super_admin" && user.schoolId !== params.data.schoolId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const results = await Promise.all(
    parsed.data.studentIds.map(async (studentId) => {
      const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, studentId));

      if (!student || !student.parentPhone) {
        return {
          studentId,
          phone: student?.parentPhone ?? "N/A",
          status: "failed",
          message: "No parent phone number",
        };
      }

      const messageTemplate = REMINDER_MESSAGES[parsed.data.reminderType];
      const message = parsed.data.message ?? messageTemplate(`${student.firstName} ${student.lastName}`, "votre école");

      logger.info(
        { studentId, phone: student.parentPhone, reminderType: parsed.data.reminderType },
        `[SIMULATED WhatsApp] Sending to ${student.parentPhone}: ${message}`,
      );

      await new Promise((r) => setTimeout(r, 50));

      return {
        studentId,
        phone: student.parentPhone,
        status: "sent",
        message: `Message sent to ${student.parentPhone}`,
      };
    }),
  );

  const sent = results.filter((r) => r.status === "sent").length;
  const failed = results.filter((r) => r.status === "failed").length;

  res.json({ sent, failed, results });
});

export default router;
