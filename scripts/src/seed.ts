import { db, schoolsTable, usersTable, studentsTable, feesTable, paymentsTable } from "@workspace/db";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("Seeding database...");

  // Create schools
  const [ecoleDakar, ecoleSaintLou] = await db
    .insert(schoolsTable)
    .values([
      {
        name: "École Privée Al-Azhar",
        address: "Rue 10, Médina",
        phone: "+221 77 123 4567",
        email: "contact@alazhar-dakar.sn",
        city: "Dakar",
      },
      {
        name: "Collège Sainte-Marie",
        address: "Boulevard du Général de Gaulle",
        phone: "+221 33 961 2345",
        email: "info@sainte-marie.sn",
        city: "Saint-Louis",
      },
    ])
    .returning();

  console.log("Schools created:", ecoleDakar.id, ecoleSaintLou.id);

  // Hash passwords
  const adminHash = await bcrypt.hash("admin123", 10);
  const parentHash = await bcrypt.hash("parent123", 10);

  // Create users
  await db.insert(usersTable).values([
    {
      email: "admin@alazhar-dakar.sn",
      passwordHash: adminHash,
      name: "Ibrahima Diallo",
      role: "school_admin",
      schoolId: ecoleDakar.id,
    },
    {
      email: "admin@sainte-marie.sn",
      passwordHash: adminHash,
      name: "Marie Dupont",
      role: "school_admin",
      schoolId: ecoleSaintLou.id,
    },
    {
      email: "super@schoolpay.sn",
      passwordHash: adminHash,
      name: "SchoolPay Admin",
      role: "super_admin",
      schoolId: null,
    },
    {
      email: "mamadou.diop@gmail.com",
      passwordHash: parentHash,
      name: "Mamadou Diop",
      role: "parent",
      schoolId: ecoleDakar.id,
    },
    {
      email: "fatou.ndiaye@gmail.com",
      passwordHash: parentHash,
      name: "Fatou Ndiaye",
      role: "parent",
      schoolId: ecoleDakar.id,
    },
  ]);

  console.log("Users created");

  // Create students for Dakar school
  const [amadou, bineta, cheikh, dieynaba, el] = await db
    .insert(studentsTable)
    .values([
      {
        schoolId: ecoleDakar.id,
        firstName: "Amadou",
        lastName: "Diop",
        classLevel: "CM2",
        parentName: "Mamadou Diop",
        parentPhone: "+221 77 234 5678",
        parentEmail: "mamadou.diop@gmail.com",
        status: "active",
      },
      {
        schoolId: ecoleDakar.id,
        firstName: "Bineta",
        lastName: "Diop",
        classLevel: "CE1",
        parentName: "Mamadou Diop",
        parentPhone: "+221 77 234 5678",
        parentEmail: "mamadou.diop@gmail.com",
        status: "active",
      },
      {
        schoolId: ecoleDakar.id,
        firstName: "Cheikh",
        lastName: "Ndiaye",
        classLevel: "6ème",
        parentName: "Fatou Ndiaye",
        parentPhone: "+221 78 345 6789",
        parentEmail: "fatou.ndiaye@gmail.com",
        status: "active",
      },
      {
        schoolId: ecoleDakar.id,
        firstName: "Dieynaba",
        lastName: "Fall",
        classLevel: "CM1",
        parentName: "Omar Fall",
        parentPhone: "+221 76 456 7890",
        parentEmail: "omar.fall@gmail.com",
        status: "active",
      },
      {
        schoolId: ecoleDakar.id,
        firstName: "El Hadji",
        lastName: "Sarr",
        classLevel: "5ème",
        parentName: "Awa Sarr",
        parentPhone: "+221 77 567 8901",
        parentEmail: "awa.sarr@gmail.com",
        status: "active",
      },
    ])
    .returning();

  console.log("Students created");

  // Create fee structures
  const [regFee, monthlyFeeCP, monthlyFeeCM, monthlyFee6e] = await db
    .insert(feesTable)
    .values([
      {
        schoolId: ecoleDakar.id,
        name: "Frais d'inscription",
        type: "registration",
        amount: "25000",
        currency: "XOF",
        description: "Frais d'inscription annuelle",
        isActive: true,
      },
      {
        schoolId: ecoleDakar.id,
        name: "Mensualité CP-CE2",
        type: "monthly",
        amount: "15000",
        currency: "XOF",
        classLevel: "CP",
        dueDay: 5,
        description: "Mensualité pour les classes CP à CE2",
        isActive: true,
      },
      {
        schoolId: ecoleDakar.id,
        name: "Mensualité CM1-CM2",
        type: "monthly",
        amount: "18000",
        currency: "XOF",
        classLevel: "CM2",
        dueDay: 5,
        description: "Mensualité pour les classes CM1 et CM2",
        isActive: true,
      },
      {
        schoolId: ecoleDakar.id,
        name: "Mensualité Collège",
        type: "monthly",
        amount: "22000",
        currency: "XOF",
        classLevel: "6ème",
        dueDay: 5,
        description: "Mensualité pour les classes de collège",
        isActive: true,
      },
    ])
    .returning();

  console.log("Fees created");

  const now = new Date();
  const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevPrevMonth = new Date(now.getFullYear(), now.getMonth() - 2, 1);

  const formatMonth = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

  // Create payments
  await db.insert(paymentsTable).values([
    // Amadou - registration paid, last month paid, current month pending
    {
      studentId: amadou.id,
      feeId: regFee.id,
      schoolId: ecoleDakar.id,
      amount: "25000",
      currency: "XOF",
      status: "paid",
      method: "wave",
      referenceNumber: "WV-2024-001",
      paidAt: new Date(now.getFullYear(), 0, 10),
      notes: "Inscription 2024-2025",
    },
    {
      studentId: amadou.id,
      feeId: monthlyFeeCM.id,
      schoolId: ecoleDakar.id,
      amount: "18000",
      currency: "XOF",
      status: "paid",
      method: "orange_money",
      referenceNumber: "OM-2024-001",
      paidAt: prevPrevMonth,
      month: formatMonth(prevPrevMonth),
    },
    {
      studentId: amadou.id,
      feeId: monthlyFeeCM.id,
      schoolId: ecoleDakar.id,
      amount: "18000",
      currency: "XOF",
      status: "paid",
      method: "cash",
      paidAt: prevMonth,
      month: formatMonth(prevMonth),
    },
    {
      studentId: amadou.id,
      feeId: monthlyFeeCM.id,
      schoolId: ecoleDakar.id,
      amount: "18000",
      currency: "XOF",
      status: "pending",
      month: formatMonth(now),
      dueDate: new Date(now.getFullYear(), now.getMonth(), 5),
    },
    // Bineta - registration paid, all months paid
    {
      studentId: bineta.id,
      feeId: regFee.id,
      schoolId: ecoleDakar.id,
      amount: "25000",
      currency: "XOF",
      status: "paid",
      method: "wave",
      paidAt: new Date(now.getFullYear(), 0, 12),
    },
    {
      studentId: bineta.id,
      feeId: monthlyFeeCP.id,
      schoolId: ecoleDakar.id,
      amount: "15000",
      currency: "XOF",
      status: "paid",
      method: "wave",
      paidAt: prevPrevMonth,
      month: formatMonth(prevPrevMonth),
    },
    {
      studentId: bineta.id,
      feeId: monthlyFeeCP.id,
      schoolId: ecoleDakar.id,
      amount: "15000",
      currency: "XOF",
      status: "paid",
      method: "wave",
      paidAt: prevMonth,
      month: formatMonth(prevMonth),
    },
    {
      studentId: bineta.id,
      feeId: monthlyFeeCP.id,
      schoolId: ecoleDakar.id,
      amount: "15000",
      currency: "XOF",
      status: "paid",
      method: "orange_money",
      paidAt: new Date(),
      month: formatMonth(now),
    },
    // Cheikh - unpaid current month
    {
      studentId: cheikh.id,
      feeId: regFee.id,
      schoolId: ecoleDakar.id,
      amount: "25000",
      currency: "XOF",
      status: "paid",
      method: "bank_transfer",
      paidAt: new Date(now.getFullYear(), 0, 8),
    },
    {
      studentId: cheikh.id,
      feeId: monthlyFee6e.id,
      schoolId: ecoleDakar.id,
      amount: "22000",
      currency: "XOF",
      status: "paid",
      method: "orange_money",
      paidAt: prevMonth,
      month: formatMonth(prevMonth),
    },
    {
      studentId: cheikh.id,
      feeId: monthlyFee6e.id,
      schoolId: ecoleDakar.id,
      amount: "22000",
      currency: "XOF",
      status: "pending",
      month: formatMonth(now),
      dueDate: new Date(now.getFullYear(), now.getMonth(), 5),
    },
    // Dieynaba - all pending
    {
      studentId: dieynaba.id,
      feeId: regFee.id,
      schoolId: ecoleDakar.id,
      amount: "25000",
      currency: "XOF",
      status: "pending",
      dueDate: new Date(now.getFullYear(), 0, 31),
    },
    {
      studentId: dieynaba.id,
      feeId: monthlyFeeCM.id,
      schoolId: ecoleDakar.id,
      amount: "18000",
      currency: "XOF",
      status: "pending",
      month: formatMonth(now),
    },
    // El Hadji - registration paid, last two months overdue
    {
      studentId: el.id,
      feeId: regFee.id,
      schoolId: ecoleDakar.id,
      amount: "25000",
      currency: "XOF",
      status: "paid",
      method: "cash",
      paidAt: new Date(now.getFullYear(), 0, 15),
    },
    {
      studentId: el.id,
      feeId: monthlyFee6e.id,
      schoolId: ecoleDakar.id,
      amount: "22000",
      currency: "XOF",
      status: "pending",
      month: formatMonth(prevMonth),
      dueDate: new Date(prevMonth.getFullYear(), prevMonth.getMonth(), 5),
    },
    {
      studentId: el.id,
      feeId: monthlyFee6e.id,
      schoolId: ecoleDakar.id,
      amount: "22000",
      currency: "XOF",
      status: "pending",
      month: formatMonth(now),
      dueDate: new Date(now.getFullYear(), now.getMonth(), 5),
    },
  ]);

  console.log("Payments created");
  console.log("\n=== Seed Complete ===");
  console.log("Login credentials:");
  console.log("  Admin (school 1): admin@alazhar-dakar.sn / admin123");
  console.log("  Admin (school 2): admin@sainte-marie.sn / admin123");
  console.log("  Super Admin:      super@schoolpay.sn / admin123");
  console.log("  Parent:           mamadou.diop@gmail.com / parent123");
  console.log("  Parent:           fatou.ndiaye@gmail.com / parent123");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  });
