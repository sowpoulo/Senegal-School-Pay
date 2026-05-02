import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import schoolsRouter from "./schools";
import studentsRouter from "./students";
import feesRouter from "./fees";
import paymentsRouter from "./payments";
import analyticsRouter from "./analytics";
import notificationsRouter from "./notifications";
import parentRouter from "./parent";
import superadminRouter from "./superadmin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(schoolsRouter);
router.use(studentsRouter);
router.use(feesRouter);
router.use(paymentsRouter);
router.use(analyticsRouter);
router.use(notificationsRouter);
router.use(parentRouter);
router.use(superadminRouter);

export default router;
