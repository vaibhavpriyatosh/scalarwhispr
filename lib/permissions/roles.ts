export type DemoRole = "Owner" | "Doctor" | "Receptionist" | "Assistant" | "Patient";

export const roleCapabilities: Record<DemoRole, string[]> = {
  Owner: ["View all dashboards", "Manage clinic settings", "Manage staff"],
  Doctor: ["Approve notes", "Verify prescriptions", "Review clinical summaries"],
  Receptionist: ["Register patients", "Book appointments", "Manage queue"],
  Assistant: ["Upload documents", "Run mock OCR", "Prepare prescription drafts"],
  Patient: ["View own appointments", "View prescriptions", "Track medication reminders"]
};
