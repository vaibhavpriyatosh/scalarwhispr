export type ExtractedMedicine = {
  medicineName: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
};

export function extractPrescriptionWithMockOcr(fileName: string): { fileName: string; status: string; medicines: ExtractedMedicine[] } {
  return {
    fileName,
    status: "Extracted by local mock OCR. Doctor verification required.",
    medicines: [
      {
        medicineName: "Azithromycin",
        strength: "500 mg",
        dosage: "1 tablet",
        frequency: "Once daily",
        duration: "3 days",
        instructions: "After food. Do not double doses."
      },
      {
        medicineName: "Cetirizine",
        strength: "10 mg",
        dosage: "1 tablet",
        frequency: "At night",
        duration: "5 days",
        instructions: "May cause drowsiness."
      }
    ]
  };
}
