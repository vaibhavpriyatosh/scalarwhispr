import { PrismaClient, AppointmentStatus, Gender, PrescriptionStatus, Role, QueueStatus, DocumentType, ReminderLogStatus, ConsultationStatus } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.medicationLog.deleteMany(),
    prisma.medicationReminder.deleteMany(),
    prisma.medicationSchedule.deleteMany(),
    prisma.medication.deleteMany(),
    prisma.patientDocument.deleteMany(),
    prisma.prescriptionDocument.deleteMany(),
    prisma.prescriptionItem.deleteMany(),
    prisma.prescription.deleteMany(),
    prisma.clinicalNote.deleteMany(),
    prisma.translationSegment.deleteMany(),
    prisma.transcriptSegment.deleteMany(),
    prisma.consultationConsent.deleteMany(),
    prisma.consultationParticipant.deleteMany(),
    prisma.consultation.deleteMany(),
    prisma.queueToken.deleteMany(),
    prisma.dailyDoctorQueue.deleteMany(),
    prisma.appointment.deleteMany(),
    prisma.patient.deleteMany(),
    prisma.doctor.deleteMany(),
    prisma.chamber.deleteMany(),
    prisma.organizationMembership.deleteMany(),
    prisma.user.deleteMany(),
    prisma.organization.deleteMany()
  ]);

  const organization = await prisma.organization.upsert({
    where: { slug: "arogyavoice-demo-clinic" },
    update: {},
    create: { name: "ArogyaVoice Demo Clinic", slug: "arogyavoice-demo-clinic" }
  });

  const owner = await prisma.user.upsert({
    where: { email: "owner@arogyavoice.demo" },
    update: {},
    create: { name: "Ananya Rao", email: "owner@arogyavoice.demo", phone: "+91 90000 10001", role: Role.OWNER, language: "English" }
  });
  await prisma.organizationMembership.upsert({
    where: { organizationId_userId: { organizationId: organization.id, userId: owner.id } },
    update: {},
    create: { organizationId: organization.id, userId: owner.id, role: Role.OWNER }
  });

  const chamberA = await prisma.chamber.create({ data: { organizationId: organization.id, name: "Chamber A", floor: "First Floor" } });
  const chamberB = await prisma.chamber.create({ data: { organizationId: organization.id, name: "Chamber B", floor: "Second Floor" } });

  const doctorUsers = await Promise.all([
    prisma.user.upsert({ where: { email: "meera@arogyavoice.demo" }, update: {}, create: { name: "Dr. Meera Sen", email: "meera@arogyavoice.demo", phone: "+91 90000 20001", role: Role.DOCTOR, language: "Hindi" } }),
    prisma.user.upsert({ where: { email: "arjun@arogyavoice.demo" }, update: {}, create: { name: "Dr. Arjun Nair", email: "arjun@arogyavoice.demo", phone: "+91 90000 20002", role: Role.DOCTOR, language: "English" } })
  ]);

  const doctors = await Promise.all([
    prisma.doctor.create({ data: { organizationId: organization.id, userId: doctorUsers[0].id, chamberId: chamberA.id, specialty: "General Medicine", availability: "09:00-14:00" } }),
    prisma.doctor.create({ data: { organizationId: organization.id, userId: doctorUsers[1].id, chamberId: chamberB.id, specialty: "Internal Medicine", availability: "12:00-18:00" } })
  ]);

  const patients = await Promise.all([
    prisma.patient.create({ data: { organizationId: organization.id, assignedDoctorId: doctors[0].id, patientCode: "AV-1001", name: "Rina Das", phone: "+91 98000 11111", age: 34, gender: Gender.FEMALE, preferredLanguage: "Bengali", lastVisit: new Date("2026-11-28T09:15:00.000Z") } }),
    prisma.patient.create({ data: { organizationId: organization.id, assignedDoctorId: doctors[0].id, patientCode: "AV-1002", name: "Sanjay Kumar", phone: "+91 98000 11111", age: 62, gender: Gender.MALE, preferredLanguage: "Hindi", lastVisit: new Date("2026-11-27T10:30:00.000Z") } }),
    prisma.patient.create({ data: { organizationId: organization.id, assignedDoctorId: doctors[1].id, patientCode: "AV-1003", name: "Lakshmi Iyer", phone: "+91 98000 22222", age: 45, gender: Gender.FEMALE, preferredLanguage: "Tamil", lastVisit: new Date("2026-11-20T13:00:00.000Z") } })
  ]);

  const appointment = await prisma.appointment.create({
    data: { organizationId: organization.id, patientId: patients[0].id, doctorId: doctors[0].id, chamberId: chamberA.id, date: new Date("2026-11-28T00:00:00.000Z"), time: "10:15", type: "Follow-up", status: AppointmentStatus.CHECKED_IN }
  });

  await prisma.appointment.createMany({
    data: [
      { organizationId: organization.id, patientId: patients[1].id, doctorId: doctors[0].id, chamberId: chamberA.id, date: new Date("2026-11-28T00:00:00.000Z"), time: "11:00", type: "Consultation", status: AppointmentStatus.CONFIRMED },
      { organizationId: organization.id, patientId: patients[2].id, doctorId: doctors[1].id, chamberId: chamberB.id, date: new Date("2026-11-29T00:00:00.000Z"), time: "12:30", type: "Lab review", status: AppointmentStatus.SCHEDULED }
    ]
  });

  const queue = await prisma.dailyDoctorQueue.create({ data: { organizationId: organization.id, doctorId: doctors[0].id, date: new Date("2026-11-28T00:00:00.000Z"), nextToken: 3 } });
  await prisma.queueToken.createMany({
    data: [
      { queueId: queue.id, patientId: patients[0].id, appointmentId: appointment.id, tokenNumber: 1, status: QueueStatus.IN_CONSULTATION },
      { queueId: queue.id, patientId: patients[1].id, tokenNumber: 2, status: QueueStatus.WAITING }
    ]
  });

  const consultation = await prisma.consultation.create({ data: { organizationId: organization.id, patientId: patients[0].id, doctorId: doctors[0].id, status: ConsultationStatus.ACTIVE } });
  await prisma.consultationConsent.create({ data: { consultationId: consultation.id, transcription: true, recording: false } });
  await prisma.transcriptSegment.create({ data: { consultationId: consultation.id, speakerRole: Role.PATIENT, language: "Bengali", text: "আমার তিন দিন ধরে জ্বর এবং মাথাব্যথা হচ্ছে।" } });
  await prisma.translationSegment.create({ data: { consultationId: consultation.id, sourceLanguage: "Bengali", targetLanguage: "Hindi", sourceText: "আমার তিন দিন ধরে জ্বর এবং মাথাব্যথা হচ্ছে।", translatedText: "मुझे तीन दिनों से बुखार और सिरदर्द है।", provider: "local-demo-adapter" } });

  const prescription = await prisma.prescription.create({ data: { organizationId: organization.id, patientId: patients[0].id, doctorId: doctors[0].id, status: PrescriptionStatus.PENDING_VERIFICATION } });
  await prisma.prescriptionItem.create({ data: { prescriptionId: prescription.id, medicineName: "Paracetamol", strength: "500 mg", dosage: "1 tablet", frequency: "Twice daily", duration: "3 days", instructions: "After food. Do not double dose after a missed reminder." } });
  await prisma.prescriptionDocument.create({ data: { prescriptionId: prescription.id, fileName: "rina-das-prescription.pdf", fileType: "application/pdf", extractionStatus: "Extracted by demo OCR, pending doctor verification" } });

  const medication = await prisma.medication.create({
    data: { organizationId: organization.id, patientId: patients[0].id, doctorId: doctors[0].id, medicineName: "Paracetamol", dosage: "500 mg", frequency: "Twice daily", duration: "3 days", startDate: new Date("2026-11-28T00:00:00.000Z"), endDate: new Date("2026-12-01T00:00:00.000Z"), verificationStatus: PrescriptionStatus.APPROVED }
  });
  await prisma.medicationSchedule.createMany({ data: [{ medicationId: medication.id, time: "08:00", instructions: "After breakfast" }, { medicationId: medication.id, time: "20:00", instructions: "After dinner" }] });
  await prisma.medicationReminder.create({ data: { medicationId: medication.id, remindAt: new Date("2026-11-28T20:00:00.000Z"), message: "It is time to take your prescribed medicine." } });
  await prisma.medicationLog.create({ data: { medicationId: medication.id, status: ReminderLogStatus.PENDING } });

  await prisma.patientDocument.createMany({
    data: [
      { organizationId: organization.id, patientId: patients[0].id, documentType: DocumentType.PRESCRIPTION, name: "Previous fever prescription", uploadedBy: "Assistant", sharingStatus: "Shared with Dr. Meera until Dec 5" },
      { organizationId: organization.id, patientId: patients[2].id, documentType: DocumentType.LAB_REPORT, name: "HbA1c report", uploadedBy: "Patient", sharingStatus: "Private" }
    ]
  });

  await prisma.notification.createMany({
    data: [
      { organizationId: organization.id, userId: owner.id, title: "Demo mode active", body: "All AI features use local mock adapters." },
      { organizationId: organization.id, title: "Medication reminder preview", body: "Rina Das has an evening reminder at 20:00." }
    ]
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
