"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Activity,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  FileText,
  Headphones,
  HeartPulse,
  Languages,
  Mic,
  Pill,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  SkipForward,
  Stethoscope,
  Upload,
  UserRound,
  Users,
  Volume2,
  X
} from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

type Role = "Owner" | "Doctor" | "Receptionist" | "Assistant" | "Patient";
type Gender = "Female" | "Male" | "Other";
type AppointmentStatus = "Scheduled" | "Confirmed" | "Checked in" | "Completed" | "Cancelled";
type QueueStatus = "Waiting" | "In consultation" | "Completed" | "Skipped";
type PrescriptionStatus = "Draft" | "Pending verification" | "Approved" | "Rejected";
type DocumentType = "Prescription" | "Lab report" | "Medical history" | "Consultation summary" | "Other";

type Doctor = {
  id: string;
  name: string;
  specialty: string;
  language: string;
  chamber: string;
  availability: string;
};

type Patient = {
  id: string;
  patientId: string;
  name: string;
  phone: string;
  age: number;
  gender: Gender;
  preferredLanguage: string;
  assignedDoctorId: string;
  lastVisit: string;
  address: string;
  clinicId: string;
};

type Appointment = {
  id: string;
  patientId: string;
  doctorId: string;
  chamber: string;
  date: string;
  time: string;
  type: string;
  status: AppointmentStatus;
};

type QueueToken = {
  id: string;
  patientId: string;
  doctorId: string;
  tokenNumber: number;
  appointmentTime: string;
  checkedInAt: string;
  status: QueueStatus;
};

type TranscriptMessage = {
  id: string;
  speaker: "Patient" | "Doctor";
  sourceLanguage: string;
  targetLanguage: string;
  originalText: string;
  translatedText: string;
  createdAt: string;
};

type Consultation = {
  id: string;
  patientId: string;
  doctorId: string;
  status: "Draft" | "Active" | "Completed" | "Approved";
  date: string;
  durationMinutes: number;
  consentRecording: boolean;
  recording: boolean;
  symptoms: string;
  observations: string;
  treatmentPlan: string;
  summary: string;
  approved: boolean;
  transcript: TranscriptMessage[];
};

type PrescriptionItem = {
  id: string;
  medicineName: string;
  strength: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
};

type Prescription = {
  id: string;
  patientId: string;
  doctorId: string;
  fileName: string;
  fileType: string;
  status: PrescriptionStatus;
  extractionStatus: string;
  uploadedAt: string;
  items: PrescriptionItem[];
};

type Medication = {
  id: string;
  patientId: string;
  doctorId: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  startDate: string;
  endDate: string;
  reminderTimes: string[];
  verificationStatus: PrescriptionStatus;
  adherence: { taken: number; skipped: number; pending: number };
};

type PatientDocument = {
  id: string;
  patientId: string;
  name: string;
  type: DocumentType;
  uploadedAt: string;
  uploadedBy: string;
  sharingStatus: string;
};

type DemoState = {
  selectedRole: Role;
  patients: Patient[];
  appointments: Appointment[];
  queue: QueueToken[];
  consultations: Consultation[];
  prescriptions: Prescription[];
  medications: Medication[];
  documents: PatientDocument[];
  notifications: { id: string; title: string; body: string; read: boolean }[];
};

type SpeechRecognitionResultEventLike = {
  results?: {
    [index: number]: {
      [index: number]: {
        transcript?: string;
      };
    };
  };
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onstart: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const languages = ["Bengali", "Hindi", "English", "Tamil", "Telugu", "Marathi"];
const roles: Role[] = ["Owner", "Doctor", "Receptionist", "Assistant", "Patient"];
const today = "2026-11-28";

const doctors: Doctor[] = [
  { id: "doc-1", name: "Dr. Meera Sen", specialty: "General Medicine", language: "Hindi", chamber: "Chamber A", availability: "09:00-14:00" },
  { id: "doc-2", name: "Dr. Arjun Nair", specialty: "Internal Medicine", language: "English", chamber: "Chamber B", availability: "12:00-18:00" },
  { id: "doc-3", name: "Dr. Kavya Reddy", specialty: "Family Health", language: "Telugu", chamber: "Chamber C", availability: "15:00-20:00" }
];

const patientSchema = z.object({
  name: z.string().min(2, "Enter the patient name"),
  phone: z.string().min(8, "Enter a valid phone"),
  age: z.number().min(0).max(120),
  gender: z.enum(["Female", "Male", "Other"]),
  preferredLanguage: z.string().min(1),
  assignedDoctorId: z.string().min(1),
  address: z.string().min(3, "Enter a short address")
});

const appointmentSchema = z.object({
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  chamber: z.string().min(1),
  date: z.string().min(1),
  time: z.string().min(1),
  type: z.string().min(2),
  status: z.enum(["Scheduled", "Confirmed", "Checked in", "Completed", "Cancelled"])
});

type PatientFormValues = z.infer<typeof patientSchema>;
type AppointmentFormValues = z.infer<typeof appointmentSchema>;

const translationMemory: Record<string, Record<string, string>> = {
  Bengali: {
    "আমার তিন দিন ধরে জ্বর এবং মাথাব্যথা হচ্ছে।": "मुझे तीन दिनों से बुखार और सिरदर्द है।",
    "আমার কাশি নেই কিন্তু শরীর ব্যথা করছে।": "मुझे खांसी नहीं है लेकिन शरीर में दर्द है।"
  },
  Hindi: {
    "आपको बुखार कब से है? क्या आपको खांसी भी है?": "আপনার জ্বর কবে থেকে? আপনার কি কাশিও আছে?",
    "आराम करें और पानी पीते रहें।": "বিশ্রাম নিন এবং পানি পান করতে থাকুন।"
  },
  English: {
    "Please take the medicine after food.": "দয়া করে খাবারের পরে ওষুধ খান।"
  },
  Tamil: {
    "எனக்கு தலைவலி உள்ளது.": "I have a headache."
  },
  Telugu: {
    "నాకు జ్వరం ఉంది.": "I have fever."
  },
  Marathi: {
    "मला ताप आहे.": "I have fever."
  }
};

function initialState(): DemoState {
  return {
    selectedRole: "Owner",
    patients: [
      { id: "pat-1", patientId: "AV-1001", name: "Rina Das", phone: "+91 98000 11111", age: 34, gender: "Female", preferredLanguage: "Bengali", assignedDoctorId: "doc-1", lastVisit: "2026-11-28", address: "Kolkata, West Bengal", clinicId: "clinic-1" },
      { id: "pat-2", patientId: "AV-1002", name: "Sanjay Kumar", phone: "+91 98000 11111", age: 62, gender: "Male", preferredLanguage: "Hindi", assignedDoctorId: "doc-1", lastVisit: "2026-11-27", address: "Howrah, West Bengal", clinicId: "clinic-1" },
      { id: "pat-3", patientId: "AV-1003", name: "Lakshmi Iyer", phone: "+91 98000 22222", age: 45, gender: "Female", preferredLanguage: "Tamil", assignedDoctorId: "doc-2", lastVisit: "2026-11-20", address: "Chennai, Tamil Nadu", clinicId: "clinic-1" },
      { id: "pat-4", patientId: "AV-1004", name: "Vikram Patil", phone: "+91 98000 33333", age: 28, gender: "Male", preferredLanguage: "Marathi", assignedDoctorId: "doc-3", lastVisit: "2026-11-18", address: "Pune, Maharashtra", clinicId: "clinic-1" }
    ],
    appointments: [
      { id: "apt-1", patientId: "pat-1", doctorId: "doc-1", chamber: "Chamber A", date: today, time: "10:15", type: "Follow-up", status: "Checked in" },
      { id: "apt-2", patientId: "pat-2", doctorId: "doc-1", chamber: "Chamber A", date: today, time: "11:00", type: "Consultation", status: "Confirmed" },
      { id: "apt-3", patientId: "pat-3", doctorId: "doc-2", chamber: "Chamber B", date: "2026-11-29", time: "12:30", type: "Lab review", status: "Scheduled" },
      { id: "apt-4", patientId: "pat-4", doctorId: "doc-3", chamber: "Chamber C", date: today, time: "16:00", type: "Walk-in", status: "Completed" }
    ],
    queue: [
      { id: "que-1", patientId: "pat-1", doctorId: "doc-1", tokenNumber: 1, appointmentTime: "10:15", checkedInAt: "09:55", status: "In consultation" },
      { id: "que-2", patientId: "pat-2", doctorId: "doc-1", tokenNumber: 2, appointmentTime: "11:00", checkedInAt: "10:20", status: "Waiting" },
      { id: "que-3", patientId: "pat-4", doctorId: "doc-3", tokenNumber: 1, appointmentTime: "16:00", checkedInAt: "15:40", status: "Completed" }
    ],
    consultations: [
      {
        id: "con-1",
        patientId: "pat-1",
        doctorId: "doc-1",
        status: "Active",
        date: today,
        durationMinutes: 18,
        consentRecording: false,
        recording: false,
        symptoms: "Fever and headache for three days",
        observations: "Temperature elevated. No breathing distress reported.",
        treatmentPlan: "Hydration, fever medicine, follow-up if fever persists beyond 48 hours.",
        summary: "Draft note generated from demo transcript. Doctor review required.",
        approved: false,
        transcript: [
          { id: "tr-1", speaker: "Patient", sourceLanguage: "Bengali", targetLanguage: "Hindi", originalText: "আমার তিন দিন ধরে জ্বর এবং মাথাব্যথা হচ্ছে।", translatedText: "मुझे तीन दिनों से बुखार और सिरदर्द है।", createdAt: "10:18" },
          { id: "tr-2", speaker: "Doctor", sourceLanguage: "Hindi", targetLanguage: "Bengali", originalText: "आपको बुखार कब से है? क्या आपको खांसी भी है?", translatedText: "আপনার জ্বর কবে থেকে? আপনার কি কাশিও আছে?", createdAt: "10:19" }
        ]
      }
    ],
    prescriptions: [
      {
        id: "rx-1",
        patientId: "pat-1",
        doctorId: "doc-1",
        fileName: "rina-das-prescription.pdf",
        fileType: "PDF",
        status: "Pending verification",
        extractionStatus: "Demo OCR extracted 2 medicines; doctor verification required.",
        uploadedAt: today,
        items: [
          { id: "item-1", medicineName: "Paracetamol", strength: "500 mg", dosage: "1 tablet", frequency: "Twice daily", duration: "3 days", instructions: "After food. Do not double dose after a missed reminder." },
          { id: "item-2", medicineName: "ORS", strength: "1 sachet", dosage: "As directed", frequency: "Once daily", duration: "2 days", instructions: "Mix with clean drinking water." }
        ]
      }
    ],
    medications: [
      { id: "med-1", patientId: "pat-1", doctorId: "doc-1", medicineName: "Paracetamol", dosage: "500 mg", frequency: "Twice daily", duration: "3 days", startDate: today, endDate: "2026-12-01", reminderTimes: ["08:00", "20:00"], verificationStatus: "Approved", adherence: { taken: 1, skipped: 0, pending: 5 } },
      { id: "med-2", patientId: "pat-3", doctorId: "doc-2", medicineName: "Metformin", dosage: "500 mg", frequency: "Once daily", duration: "30 days", startDate: "2026-11-20", endDate: "2026-12-20", reminderTimes: ["09:00"], verificationStatus: "Approved", adherence: { taken: 7, skipped: 1, pending: 22 } }
    ],
    documents: [
      { id: "docu-1", patientId: "pat-1", name: "Previous fever prescription", type: "Prescription", uploadedAt: "2026-11-20", uploadedBy: "Assistant", sharingStatus: "Shared with Dr. Meera until Dec 5" },
      { id: "docu-2", patientId: "pat-3", name: "HbA1c report", type: "Lab report", uploadedAt: "2026-11-18", uploadedBy: "Patient", sharingStatus: "Private" },
      { id: "docu-3", patientId: "pat-2", name: "Hypertension history", type: "Medical history", uploadedAt: "2026-11-15", uploadedBy: "Receptionist", sharingStatus: "Clinic only" }
    ],
    notifications: [
      { id: "note-1", title: "Demo mode active", body: "Translation, OCR, summaries, and notifications use local mock adapters.", read: false },
      { id: "note-2", title: "Medication reminder", body: "Rina Das has an evening reminder at 20:00.", read: false }
    ]
  };
}

const navItems = [
  { key: "Overview", icon: Activity },
  { key: "Patients", icon: Users },
  { key: "Appointments", icon: CalendarDays },
  { key: "Queue Management", icon: ClipboardList },
  { key: "Consultations", icon: Languages },
  { key: "Prescriptions", icon: FileText },
  { key: "Medications", icon: Pill },
  { key: "Medical Records", icon: ShieldCheck },
  { key: "Staff & Doctors", icon: Stethoscope },
  { key: "Settings", icon: Settings }
] as const;

type NavKey = (typeof navItems)[number]["key"];

const rolePolicy: Record<Role, {
  nav: NavKey[];
  patientId?: string;
  doctorId?: string;
  actions: {
    addPatient: boolean;
    bookAppointment: boolean;
    manageQueue: boolean;
    useVoiceWorkspace: boolean;
    approveClinicalNote: boolean;
    uploadPrescription: boolean;
    approvePrescription: boolean;
    createMedicationSchedule: boolean;
    logMedication: boolean;
    shareRecords: boolean;
    resetDemoData: boolean;
  };
}> = {
  Owner: {
    nav: ["Overview", "Patients", "Appointments", "Queue Management", "Consultations", "Prescriptions", "Medications", "Medical Records", "Staff & Doctors", "Settings"],
    actions: { addPatient: true, bookAppointment: true, manageQueue: true, useVoiceWorkspace: true, approveClinicalNote: true, uploadPrescription: true, approvePrescription: true, createMedicationSchedule: true, logMedication: true, shareRecords: true, resetDemoData: true }
  },
  Doctor: {
    nav: ["Overview", "Patients", "Appointments", "Queue Management", "Consultations", "Prescriptions", "Medications", "Medical Records", "Settings"],
    doctorId: "doc-1",
    actions: { addPatient: false, bookAppointment: false, manageQueue: true, useVoiceWorkspace: true, approveClinicalNote: true, uploadPrescription: false, approvePrescription: true, createMedicationSchedule: true, logMedication: false, shareRecords: true, resetDemoData: false }
  },
  Receptionist: {
    nav: ["Overview", "Patients", "Appointments", "Queue Management", "Medical Records", "Settings"],
    actions: { addPatient: true, bookAppointment: true, manageQueue: true, useVoiceWorkspace: false, approveClinicalNote: false, uploadPrescription: false, approvePrescription: false, createMedicationSchedule: false, logMedication: false, shareRecords: true, resetDemoData: false }
  },
  Assistant: {
    nav: ["Overview", "Patients", "Consultations", "Prescriptions", "Medications", "Medical Records", "Settings"],
    actions: { addPatient: false, bookAppointment: false, manageQueue: false, useVoiceWorkspace: true, approveClinicalNote: false, uploadPrescription: true, approvePrescription: false, createMedicationSchedule: false, logMedication: false, shareRecords: true, resetDemoData: false }
  },
  Patient: {
    nav: ["Overview", "Appointments", "Consultations", "Prescriptions", "Medications", "Medical Records", "Settings"],
    patientId: "pat-1",
    actions: { addPatient: false, bookAppointment: false, manageQueue: false, useVoiceWorkspace: true, approveClinicalNote: false, uploadPrescription: false, approvePrescription: false, createMedicationSchedule: false, logMedication: true, shareRecords: true, resetDemoData: false }
  }
};

function getVisibleState(state: DemoState): DemoState {
  const policy = rolePolicy[state.selectedRole];
  if (policy.patientId) {
    return {
      ...state,
      patients: state.patients.filter((patient) => patient.id === policy.patientId),
      appointments: state.appointments.filter((appointment) => appointment.patientId === policy.patientId),
      queue: state.queue.filter((token) => token.patientId === policy.patientId),
      consultations: state.consultations.filter((consultation) => consultation.patientId === policy.patientId),
      prescriptions: state.prescriptions.filter((prescription) => prescription.patientId === policy.patientId),
      medications: state.medications.filter((medication) => medication.patientId === policy.patientId),
      documents: state.documents.filter((document) => document.patientId === policy.patientId)
    };
  }
  if (policy.doctorId) {
    const patientIds = new Set(state.patients.filter((patient) => patient.assignedDoctorId === policy.doctorId).map((patient) => patient.id));
    return {
      ...state,
      patients: state.patients.filter((patient) => patientIds.has(patient.id)),
      appointments: state.appointments.filter((appointment) => appointment.doctorId === policy.doctorId || patientIds.has(appointment.patientId)),
      queue: state.queue.filter((token) => token.doctorId === policy.doctorId || patientIds.has(token.patientId)),
      consultations: state.consultations.filter((consultation) => consultation.doctorId === policy.doctorId || patientIds.has(consultation.patientId)),
      prescriptions: state.prescriptions.filter((prescription) => prescription.doctorId === policy.doctorId || patientIds.has(prescription.patientId)),
      medications: state.medications.filter((medication) => medication.doctorId === policy.doctorId || patientIds.has(medication.patientId)),
      documents: state.documents.filter((document) => patientIds.has(document.patientId))
    };
  }
  return state;
}

function translateLocally(text: string, sourceLanguage: string, targetLanguage: string) {
  const direct = translationMemory[sourceLanguage]?.[text];
  if (direct) return direct;
  if (!text.trim()) return "";
  return `[Demo ${sourceLanguage} to ${targetLanguage}] ${text}`;
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export default function ArogyaVoiceApp() {
  const [active, setActive] = useState<NavKey>("Overview");
  const [state, setState] = useState<DemoState>(() => initialState());
  const [query, setQuery] = useState("");
  const [selectedPatientId, setSelectedPatientId] = useState("pat-1");
  const [appointmentView, setAppointmentView] = useState<"list" | "calendar">("list");
  const [voiceSide, setVoiceSide] = useState<"Patient" | "Doctor">("Patient");
  const [manualText, setManualText] = useState("আমার তিন দিন ধরে জ্বর এবং মাথাব্যথা হচ্ছে।");
  const [patientLanguage, setPatientLanguage] = useState("Bengali");
  const [doctorLanguage, setDoctorLanguage] = useState("Hindi");
  const [voiceStatus, setVoiceStatus] = useState("Ready for manual input or microphone capture");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const saved = window.localStorage.getItem("arogyavoice-demo-state");
      if (!saved) return;
      try {
        setState(JSON.parse(saved) as DemoState);
      } catch {
        window.localStorage.removeItem("arogyavoice-demo-state");
      }
    });
  }, []);

  useEffect(() => {
    window.localStorage.setItem("arogyavoice-demo-state", JSON.stringify(state));
  }, [state]);

  const policy = rolePolicy[state.selectedRole];
  const visibleNavItems = navItems.filter((item) => policy.nav.includes(item.key));
  const activeView = policy.nav.includes(active) ? active : policy.nav[0];
  const visibleState = useMemo(() => getVisibleState(state), [state]);
  const selectedPatient = visibleState.patients.find((patient) => patient.id === selectedPatientId) || visibleState.patients[0] || state.patients[0];
  const selectedDoctor = doctors.find((doctor) => doctor.id === selectedPatient.assignedDoctorId) || doctors[0];
  const activeConsultation = visibleState.consultations[0] || state.consultations[0];

  const metrics = useMemo(() => {
    const todaysAppointments = visibleState.appointments.filter((appointment) => appointment.date === today);
    return {
      totalPatients: visibleState.patients.length,
      todayAppointments: todaysAppointments.length,
      waiting: visibleState.queue.filter((token) => token.status === "Waiting").length,
      completed: todaysAppointments.filter((appointment) => appointment.status === "Completed").length,
      activeMeds: visibleState.medications.filter((med) => med.verificationStatus === "Approved").length
    };
  }, [visibleState]);

  function updateRole(role: Role) {
    const nextNav = rolePolicy[role].nav;
    if (!nextNav.includes(active)) setActive(nextNav[0]);
    if (rolePolicy[role].patientId) setSelectedPatientId(rolePolicy[role].patientId);
    setState((current) => ({ ...current, selectedRole: role }));
  }

  function addPatient(values: PatientFormValues) {
    const patient: Patient = {
      id: crypto.randomUUID(),
      patientId: `AV-${1001 + state.patients.length}`,
      name: values.name,
      phone: values.phone,
      age: values.age,
      gender: values.gender,
      preferredLanguage: values.preferredLanguage,
      assignedDoctorId: values.assignedDoctorId,
      lastVisit: today,
      address: values.address,
      clinicId: "clinic-1"
    };
    setState((current) => ({ ...current, patients: [patient, ...current.patients] }));
    setSelectedPatientId(patient.id);
  }

  function addAppointment(values: AppointmentFormValues) {
    const appointment: Appointment = { id: crypto.randomUUID(), ...values };
    setState((current) => ({ ...current, appointments: [appointment, ...current.appointments] }));
  }

  function changeAppointmentStatus(id: string, status: AppointmentStatus) {
    setState((current) => ({
      ...current,
      appointments: current.appointments.map((appointment) => appointment.id === id ? { ...appointment, status } : appointment)
    }));
  }

  function registerWalkIn(patientId = selectedPatient.id, doctorId = selectedDoctor.id) {
    const doctorTokens = state.queue.filter((token) => token.doctorId === doctorId);
    const token: QueueToken = {
      id: crypto.randomUUID(),
      patientId,
      doctorId,
      tokenNumber: Math.max(0, ...doctorTokens.map((item) => item.tokenNumber)) + 1,
      appointmentTime: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      checkedInAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      status: "Waiting"
    };
    setState((current) => ({ ...current, queue: [...current.queue, token] }));
    setActive("Queue Management");
  }

  function updateQueue(id: string, status: QueueStatus) {
    setState((current) => ({
      ...current,
      queue: current.queue.map((token) => token.id === id ? { ...token, status } : token)
    }));
  }

  function callNextPatient(doctorId: string) {
    const next = state.queue.find((token) => token.doctorId === doctorId && token.status === "Waiting");
    if (next) updateQueue(next.id, "In consultation");
  }

  function submitVoiceText(text = manualText) {
    const speaker = voiceSide;
    const sourceLanguage = speaker === "Patient" ? patientLanguage : doctorLanguage;
    const targetLanguage = speaker === "Patient" ? doctorLanguage : patientLanguage;
    setVoiceStatus("Processing local demo translation");
    const translatedText = translateLocally(text, sourceLanguage, targetLanguage);
    const message: TranscriptMessage = {
      id: crypto.randomUUID(),
      speaker,
      sourceLanguage,
      targetLanguage,
      originalText: text,
      translatedText,
      createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    setState((current) => ({
      ...current,
      consultations: current.consultations.map((consultation, index) =>
        index === 0 ? { ...consultation, transcript: [...consultation.transcript, message] } : consultation
      )
    }));
    setVoiceStatus("Translated with local mock adapter. Review before clinical use.");
    speakText(translatedText, targetLanguage);
  }

  function startListening() {
    const speechWindow = window as Window & typeof globalThis & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatus("Speech recognition is not supported here. Manual input remains fully available.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = languageCode(voiceSide === "Patient" ? patientLanguage : doctorLanguage);
    recognition.interimResults = false;
    recognition.onstart = () => {
      setIsListening(true);
      setVoiceStatus("Listening through browser speech recognition");
    };
    recognition.onerror = () => {
      setIsListening(false);
      setVoiceStatus("Microphone capture failed or permission was denied. Use manual text input.");
    };
    recognition.onresult = (event: SpeechRecognitionResultEventLike) => {
      const text = event.results?.[0]?.[0]?.transcript || "";
      setManualText(text);
      setIsListening(false);
      submitVoiceText(text);
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  }

  function stopListening() {
    recognitionRef.current?.stop?.();
    setIsListening(false);
  }

  function speakText(text: string, language: string) {
    if (!("speechSynthesis" in window)) {
      setVoiceStatus("Speech synthesis is unavailable in this browser. Translation text is shown.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageCode(language);
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function generateSummary() {
    const transcriptText = activeConsultation.transcript.map((item) => `${item.speaker}: ${item.translatedText}`).join("\n");
    const summary = `Demo-generated clinical draft. Patient reports ${activeConsultation.symptoms || "symptoms captured during the visit"}. Transcript highlights:\n${transcriptText}\n\nDoctor must edit and approve before finalizing.`;
    setState((current) => ({
      ...current,
      consultations: current.consultations.map((consultation) => consultation.id === activeConsultation.id ? { ...consultation, summary, approved: false, status: "Draft" } : consultation)
    }));
  }

  function updateConsultation<K extends keyof Consultation>(key: K, value: Consultation[K]) {
    setState((current) => ({
      ...current,
      consultations: current.consultations.map((consultation) => consultation.id === activeConsultation.id ? { ...consultation, [key]: value } : consultation)
    }));
  }

  function uploadPrescription(fileName: string) {
    const prescription: Prescription = {
      id: crypto.randomUUID(),
      patientId: selectedPatient.id,
      doctorId: selectedDoctor.id,
      fileName,
      fileType: fileName.toLowerCase().endsWith(".pdf") ? "PDF" : "Image",
      status: "Pending verification",
      extractionStatus: "Demo OCR complete. Extracted medication details require doctor approval.",
      uploadedAt: today,
      items: [
        { id: crypto.randomUUID(), medicineName: "Azithromycin", strength: "500 mg", dosage: "1 tablet", frequency: "Once daily", duration: "3 days", instructions: "After food. Do not double doses." },
        { id: crypto.randomUUID(), medicineName: "Cetirizine", strength: "10 mg", dosage: "1 tablet", frequency: "At night", duration: "5 days", instructions: "May cause drowsiness." }
      ]
    };
    setState((current) => ({ ...current, prescriptions: [prescription, ...current.prescriptions] }));
  }

  function updatePrescription(id: string, status: PrescriptionStatus) {
    setState((current) => ({ ...current, prescriptions: current.prescriptions.map((rx) => rx.id === id ? { ...rx, status } : rx) }));
  }

  function addMedicationFromPrescription(rx: Prescription) {
    if (rx.status !== "Approved") return;
    const newMeds = rx.items.map((item) => ({
      id: crypto.randomUUID(),
      patientId: rx.patientId,
      doctorId: rx.doctorId,
      medicineName: item.medicineName,
      dosage: item.strength,
      frequency: item.frequency,
      duration: item.duration,
      startDate: today,
      endDate: "2026-12-05",
      reminderTimes: item.frequency.includes("night") || item.frequency.includes("night") ? ["21:00"] : ["08:00"],
      verificationStatus: "Approved" as PrescriptionStatus,
      adherence: { taken: 0, skipped: 0, pending: 3 }
    }));
    setState((current) => ({ ...current, medications: [...newMeds, ...current.medications] }));
  }

  function updateMedicationLog(id: string, action: "taken" | "skipped") {
    setState((current) => ({
      ...current,
      medications: current.medications.map((med) => {
        if (med.id !== id) return med;
        return {
          ...med,
          adherence: {
            ...med.adherence,
            [action]: med.adherence[action] + 1,
            pending: Math.max(0, med.adherence.pending - 1)
          }
        };
      })
    }));
  }

  function shareDocument(id: string) {
    setState((current) => ({
      ...current,
      documents: current.documents.map((document) => document.id === id ? { ...document, sharingStatus: "Shared with selected doctor for 7 days" } : document)
    }));
  }

  const headerTitle = activeView === "Overview" ? roleOverviewTitle(state.selectedRole) : activeView;

  return (
    <main className="min-h-screen bg-[#f6f8fb] text-slate-950">
      <div className="flex min-h-screen">
        <aside className={cn("fixed inset-y-0 left-0 z-30 w-72 border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0", sidebarOpen ? "translate-x-0" : "-translate-x-full")}>
          <div className="flex h-20 items-center gap-3 border-b border-slate-200 px-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-600 text-white">
              <HeartPulse size={24} />
            </div>
            <div>
              <p className="text-lg font-bold">ArogyaVoice</p>
              <p className="text-xs font-medium text-teal-700">Every Language. Better Healthcare.</p>
            </div>
          </div>
          <nav className="space-y-1 p-3">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  onClick={() => {
                    setActive(item.key);
                    setSidebarOpen(false);
                  }}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition", activeView === item.key ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100")}
                >
                  <Icon size={18} />
                  <span>{item.key}</span>
                </button>
              );
            })}
          </nav>
          <div className="m-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <p className="font-semibold">Demo mode</p>
            <p className="mt-1 text-xs leading-5">No external API keys. Translation, OCR, summaries, and reminders are local simulations.</p>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex min-h-20 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-6">
            <button className="rounded-lg border border-slate-200 p-2 lg:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open navigation">
              <ChevronRight size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">ArogyaVoice Demo Clinic</p>
              <h1 className="truncate text-xl font-bold text-slate-950">{headerTitle}</h1>
            </div>
            <label className="hidden min-w-64 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <Search size={16} className="text-slate-500" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={state.selectedRole === "Patient" ? "Search my records" : "Search patients, phone, records"} className="w-full bg-transparent text-sm outline-none" />
            </label>
            <select className="hidden rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold md:block" defaultValue="clinic-1" aria-label="Clinic selector">
              <option value="clinic-1">Demo Clinic</option>
              <option value="clinic-2">Satellite Chamber</option>
            </select>
            <button className="relative rounded-lg border border-slate-200 p-2" aria-label="Notifications">
              <Bell size={18} />
              <span className="absolute -right-1 -top-1 h-4 min-w-4 rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">{state.notifications.filter((note) => !note.read).length}</span>
            </button>
            <select value={state.selectedRole} onChange={(event) => updateRole(event.target.value as Role)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold" aria-label="Role selector">
              {roles.map((role) => <option key={role}>{role}</option>)}
            </select>
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 lg:flex">
              <UserRound size={18} className="text-teal-700" />
              <div className="text-xs">
                <p className="font-bold">Ananya Rao</p>
                <p className="text-slate-500">{state.selectedRole}</p>
              </div>
            </div>
          </header>

          <div className="p-4 lg:p-6">
            {activeView === "Overview" && <Overview state={visibleState} metrics={metrics} setActive={setActive} role={state.selectedRole} availableNav={policy.nav} />}
            {activeView === "Patients" && <PatientsView state={visibleState} query={query} selectedPatientId={selectedPatient.id} setSelectedPatientId={setSelectedPatientId} addPatient={addPatient} registerWalkIn={registerWalkIn} canAddPatient={policy.actions.addPatient} canRegisterWalkIn={policy.actions.manageQueue} />}
            {activeView === "Appointments" && <AppointmentsView state={visibleState} view={appointmentView} setView={setAppointmentView} addAppointment={addAppointment} changeAppointmentStatus={changeAppointmentStatus} canBook={policy.actions.bookAppointment} canManage={policy.actions.bookAppointment || policy.actions.manageQueue} role={state.selectedRole} />}
            {activeView === "Queue Management" && <QueueView state={visibleState} callNextPatient={callNextPatient} updateQueue={updateQueue} registerWalkIn={registerWalkIn} canManage={policy.actions.manageQueue} />}
            {activeView === "Consultations" && (
              <ConsultationsView
                state={visibleState}
                selectedPatient={selectedPatient}
                selectedDoctor={selectedDoctor}
                activeConsultation={activeConsultation}
                patientLanguage={patientLanguage}
                doctorLanguage={doctorLanguage}
                setPatientLanguage={setPatientLanguage}
                setDoctorLanguage={setDoctorLanguage}
                voiceSide={voiceSide}
                setVoiceSide={setVoiceSide}
                manualText={manualText}
                setManualText={setManualText}
                voiceStatus={voiceStatus}
                isListening={isListening}
                isSpeaking={isSpeaking}
                startListening={startListening}
                stopListening={stopListening}
                submitVoiceText={submitVoiceText}
                speakText={speakText}
                generateSummary={generateSummary}
                updateConsultation={updateConsultation}
                canUseVoice={policy.actions.useVoiceWorkspace}
                canApprove={policy.actions.approveClinicalNote}
              />
            )}
            {activeView === "Prescriptions" && <PrescriptionsView state={visibleState} uploadPrescription={uploadPrescription} updatePrescription={updatePrescription} addMedicationFromPrescription={addMedicationFromPrescription} canUpload={policy.actions.uploadPrescription} canApprove={policy.actions.approvePrescription} canCreateMedication={policy.actions.createMedicationSchedule} />}
            {activeView === "Medications" && <MedicationsView state={visibleState} updateMedicationLog={updateMedicationLog} canLog={policy.actions.logMedication} />}
            {activeView === "Medical Records" && <RecordsView state={visibleState} shareDocument={shareDocument} canShare={policy.actions.shareRecords} />}
            {activeView === "Staff & Doctors" && <StaffView role={state.selectedRole} />}
            {activeView === "Settings" && <SettingsView state={visibleState} reset={() => setState(initialState())} canReset={policy.actions.resetDemoData} role={state.selectedRole} />}
          </div>
        </section>
      </div>
    </main>
  );
}

function Overview({ state, metrics, setActive, role, availableNav }: { state: DemoState; metrics: Record<string, number>; setActive: (key: NavKey) => void; role: Role; availableNav: NavKey[] }) {
  const appointmentTrend = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) => ({ day, appointments: [8, 10, 12, 9, 14, metrics.todayAppointments][index], completed: [6, 8, 10, 7, 12, metrics.completed][index] }));
  const statusData = ["Scheduled", "Confirmed", "Checked in", "Completed", "Cancelled"].map((status) => ({ name: status, value: state.appointments.filter((appointment) => appointment.status === status).length }));
  const visitsData = state.patients.map((patient) => ({ name: patient.name.split(" ")[0], visits: state.consultations.filter((consultation) => consultation.patientId === patient.id).length + state.appointments.filter((appointment) => appointment.patientId === patient.id).length }));
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="Registered patients" value={metrics.totalPatients} icon={Users} />
        <MetricCard label="Today's appointments" value={metrics.todayAppointments} icon={CalendarDays} />
        <MetricCard label="Patients waiting" value={metrics.waiting} icon={ClipboardList} />
        <MetricCard label="Completed today" value={metrics.completed} icon={Check} />
        <MetricCard label="Active medications" value={metrics.activeMeds} icon={Pill} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <Panel title="Appointments over time" action={availableNav.includes("Appointments") ? <button onClick={() => setActive("Appointments")} className="text-sm font-semibold text-teal-700">{role === "Patient" || role === "Doctor" ? "View" : "Manage"}</button> : undefined}>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={appointmentTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Area type="monotone" dataKey="appointments" stroke="#0f766e" fill="#ccfbf1" />
                <Area type="monotone" dataKey="completed" stroke="#16a34a" fill="#dcfce7" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Status distribution">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                  {statusData.map((entry, index) => <Cell key={entry.name} fill={["#14b8a6", "#0f766e", "#f59e0b", "#22c55e", "#ef4444"][index]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="Live patient queue">
          <List items={state.queue.slice(0, 4).map((token) => `${patientName(state, token.patientId)} • Token ${token.tokenNumber} • ${token.status}`)} />
        </Panel>
        <Panel title="Recent activity">
          <List items={state.consultations.flatMap((consultation) => consultation.transcript.slice(-2).map((item) => `${item.speaker}: ${item.translatedText}`))} />
        </Panel>
        <Panel title="Follow-up reminders">
          <List items={state.medications.map((med) => `${patientName(state, med.patientId)} • ${med.medicineName} • ${med.reminderTimes.join(", ")}`)} />
        </Panel>
      </div>
      <Panel title="Patient visits">
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={visitsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="visits" fill="#0f766e" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
}

function PatientsView({ state, query, selectedPatientId, setSelectedPatientId, addPatient, registerWalkIn, canAddPatient, canRegisterWalkIn }: { state: DemoState; query: string; selectedPatientId: string; setSelectedPatientId: (id: string) => void; addPatient: (values: PatientFormValues) => void; registerWalkIn: (patientId?: string, doctorId?: string) => void; canAddPatient: boolean; canRegisterWalkIn: boolean }) {
  const [tab, setTab] = useState("Overview");
  const form = useForm<PatientFormValues>({ resolver: zodResolver(patientSchema), defaultValues: { name: "", phone: "", age: 30, gender: "Female", preferredLanguage: "Bengali", assignedDoctorId: "doc-1", address: "" } });
  const filtered = state.patients.filter((patient) => `${patient.name} ${patient.phone} ${patient.patientId}`.toLowerCase().includes(query.toLowerCase()));
  const selected = state.patients.find((patient) => patient.id === selectedPatientId) || state.patients[0];
  return (
    <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
      <Panel title="Patient directory" action={<span className="text-xs font-semibold text-slate-500">Family phone numbers supported</span>}>
        <div className="space-y-3">
          {filtered.map((patient) => (
            <button key={patient.id} onClick={() => setSelectedPatientId(patient.id)} className={cn("w-full rounded-lg border p-3 text-left transition", selectedPatientId === patient.id ? "border-teal-400 bg-teal-50" : "border-slate-200 bg-white hover:bg-slate-50")}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold">{patient.name}</p>
                  <p className="text-sm text-slate-600">{patient.patientId} • {patient.phone}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold">{patient.preferredLanguage}</span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{patient.age} years • {patient.gender} • {doctorName(patient.assignedDoctorId)}</p>
            </button>
          ))}
        </div>
      </Panel>
      <div className="space-y-4">
        {canAddPatient && (
          <Panel title="Add patient" action={<Plus size={18} className="text-teal-700" />}>
            <form onSubmit={form.handleSubmit((values) => { addPatient(values); form.reset(); })} className="grid gap-3 md:grid-cols-2">
              <Field label="Name" error={form.formState.errors.name?.message}><input {...form.register("name")} className="input" /></Field>
              <Field label="Phone" error={form.formState.errors.phone?.message}><input {...form.register("phone")} className="input" /></Field>
              <Field label="Age" error={form.formState.errors.age?.message}><input type="number" {...form.register("age", { valueAsNumber: true })} className="input" /></Field>
              <Field label="Gender"><select {...form.register("gender")} className="input"><option>Female</option><option>Male</option><option>Other</option></select></Field>
              <Field label="Preferred language"><select {...form.register("preferredLanguage")} className="input">{languages.map((language) => <option key={language}>{language}</option>)}</select></Field>
              <Field label="Assigned doctor"><select {...form.register("assignedDoctorId")} className="input">{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</select></Field>
              <Field label="Address" error={form.formState.errors.address?.message}><input {...form.register("address")} className="input" /></Field>
              <div className="flex items-end"><button className="btn-primary w-full" type="submit"><Plus size={16} /> Add patient</button></div>
            </form>
          </Panel>
        )}
        <Panel title={`${selected.name} profile`} action={canRegisterWalkIn ? <button onClick={() => registerWalkIn(selected.id, selected.assignedDoctorId)} className="btn-secondary"><ClipboardList size={16} /> Walk-in</button> : undefined}>
          <div className="mb-3 flex flex-wrap gap-2">
            {["Overview", "Consultations", "Prescriptions", "Medical Documents", "Medications", "Appointments"].map((item) => <button key={item} onClick={() => setTab(item)} className={cn("rounded-lg px-3 py-2 text-sm font-semibold", tab === item ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-700")}>{item}</button>)}
          </div>
          <PatientTab tab={tab} state={state} patient={selected} />
        </Panel>
      </div>
    </div>
  );
}

function AppointmentsView({ state, view, setView, addAppointment, changeAppointmentStatus, canBook, canManage, role }: { state: DemoState; view: "list" | "calendar"; setView: (view: "list" | "calendar") => void; addAppointment: (values: AppointmentFormValues) => void; changeAppointmentStatus: (id: string, status: AppointmentStatus) => void; canBook: boolean; canManage: boolean; role: Role }) {
  const form = useForm<AppointmentFormValues>({ resolver: zodResolver(appointmentSchema), defaultValues: { patientId: state.patients[0]?.id, doctorId: "doc-1", chamber: "Chamber A", date: today, time: "09:30", type: "Consultation", status: "Scheduled" } });
  const [filter, setFilter] = useState("All");
  const appointments = state.appointments.filter((appointment) => filter === "All" || appointment.status === filter);
  return (
    <div className="space-y-4">
      {canBook && (
        <Panel title="Book appointment">
          <form onSubmit={form.handleSubmit((values) => { addAppointment(values); form.reset({ ...values, time: "10:00" }); })} className="grid gap-3 md:grid-cols-4">
            <Field label="Patient"><select {...form.register("patientId")} className="input">{state.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}</select></Field>
            <Field label="Doctor"><select {...form.register("doctorId")} className="input">{doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.name}</option>)}</select></Field>
            <Field label="Chamber"><input {...form.register("chamber")} className="input" /></Field>
            <Field label="Date"><input type="date" {...form.register("date")} className="input" /></Field>
            <Field label="Time"><input type="time" {...form.register("time")} className="input" /></Field>
            <Field label="Type"><input {...form.register("type")} className="input" /></Field>
            <Field label="Status"><select {...form.register("status")} className="input">{["Scheduled", "Confirmed", "Checked in", "Completed", "Cancelled"].map((status) => <option key={status}>{status}</option>)}</select></Field>
            <div className="flex items-end"><button className="btn-primary w-full" type="submit"><CalendarDays size={16} /> Book</button></div>
          </form>
        </Panel>
      )}
      <Panel title="Appointments" action={<div className="flex gap-2"><button onClick={() => setView("list")} className={cn("btn-small", view === "list" && "bg-teal-600 text-white")}>List</button><button onClick={() => setView("calendar")} className={cn("btn-small", view === "calendar" && "bg-teal-600 text-white")}>Calendar</button></div>}>
        <div className="mb-3 flex flex-wrap gap-2">{["All", "Scheduled", "Confirmed", "Checked in", "Completed", "Cancelled"].map((status) => <button key={status} onClick={() => setFilter(status)} className={cn("btn-small", filter === status && "bg-slate-900 text-white")}>{status}</button>)}</div>
        {view === "list" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{appointments.map((appointment) => <tr key={appointment.id} className="border-t border-slate-100"><td className="p-3 font-semibold">{patientName(state, appointment.patientId)}</td><td>{doctorName(appointment.doctorId)}</td><td>{appointment.date}</td><td>{appointment.time}</td><td>{appointment.type}</td><td><StatusBadge label={appointment.status} /></td><td>{canManage ? <select value={appointment.status} onChange={(event) => changeAppointmentStatus(appointment.id, event.target.value as AppointmentStatus)} className="input py-1">{["Scheduled", "Confirmed", "Checked in", "Completed", "Cancelled"].map((status) => <option key={status}>{status}</option>)}</select> : <span className="text-slate-500">{role === "Patient" ? "View only" : "Read only"}</span>}</td></tr>)}</tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">{appointments.map((appointment) => <div key={appointment.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="font-bold">{appointment.date} at {appointment.time}</p><p className="text-sm text-slate-600">{patientName(state, appointment.patientId)} with {doctorName(appointment.doctorId)}</p><StatusBadge label={appointment.status} /></div>)}</div>
        )}
      </Panel>
    </div>
  );
}

function QueueView({ state, callNextPatient, updateQueue, registerWalkIn, canManage }: { state: DemoState; callNextPatient: (doctorId: string) => void; updateQueue: (id: string, status: QueueStatus) => void; registerWalkIn: () => void; canManage: boolean }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">{doctors.map((doctor) => <Panel key={doctor.id} title={doctor.name} action={canManage ? <button onClick={() => callNextPatient(doctor.id)} className="btn-secondary"><Headphones size={16} /> Call next</button> : undefined}><p className="text-sm text-slate-600">{doctor.chamber} • {doctor.availability}</p><p className="mt-2 text-2xl font-bold">{state.queue.filter((token) => token.doctorId === doctor.id && token.status === "Waiting").length} waiting</p></Panel>)}</div>
      <Panel title="Live queue" action={canManage ? <button onClick={() => registerWalkIn()} className="btn-primary"><Plus size={16} /> Register walk-in</button> : undefined}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Token</th><th>Patient</th><th>Doctor</th><th>Appointment</th><th>Waiting</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{state.queue.map((token) => <tr key={token.id} className="border-t border-slate-100"><td className="p-3 font-bold">#{token.tokenNumber}</td><td>{patientName(state, token.patientId)}</td><td>{doctorName(token.doctorId)}</td><td>{token.appointmentTime}</td><td>{waitingDuration(token.checkedInAt)}</td><td><StatusBadge label={token.status} /></td><td className="flex flex-wrap gap-2 py-2">{canManage ? <><button onClick={() => updateQueue(token.id, "In consultation")} className="btn-small"><Mic size={14} /> Start</button><button onClick={() => updateQueue(token.id, "Completed")} className="btn-small"><Check size={14} /> Done</button><button onClick={() => updateQueue(token.id, "Skipped")} className="btn-small"><SkipForward size={14} /> Skip</button></> : <span className="text-slate-500">Read only</span>}</td></tr>)}</tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function ConsultationsView(props: {
  state: DemoState;
  selectedPatient: Patient;
  selectedDoctor: Doctor;
  activeConsultation: Consultation;
  patientLanguage: string;
  doctorLanguage: string;
  setPatientLanguage: (language: string) => void;
  setDoctorLanguage: (language: string) => void;
  voiceSide: "Patient" | "Doctor";
  setVoiceSide: (side: "Patient" | "Doctor") => void;
  manualText: string;
  setManualText: (text: string) => void;
  voiceStatus: string;
  isListening: boolean;
  isSpeaking: boolean;
  startListening: () => void;
  stopListening: () => void;
  submitVoiceText: (text?: string) => void;
  speakText: (text: string, language: string) => void;
  generateSummary: () => void;
  updateConsultation: <K extends keyof Consultation>(key: K, value: Consultation[K]) => void;
  canUseVoice: boolean;
  canApprove: boolean;
}) {
  const { selectedPatient, selectedDoctor, activeConsultation } = props;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <VoicePanel title="Patient panel" person={selectedPatient.name} language={props.patientLanguage} languageSetter={props.setPatientLanguage} active={props.voiceSide === "Patient"} onActivate={() => props.setVoiceSide("Patient")} latestOriginal={latestFor(activeConsultation, "Patient")?.originalText} latestTranslated={latestFor(activeConsultation, "Doctor")?.translatedText} />
        <VoicePanel title="Doctor panel" person={selectedDoctor.name} language={props.doctorLanguage} languageSetter={props.setDoctorLanguage} active={props.voiceSide === "Doctor"} onActivate={() => props.setVoiceSide("Doctor")} latestOriginal={latestFor(activeConsultation, "Doctor")?.originalText} latestTranslated={latestFor(activeConsultation, "Patient")?.translatedText} />
      </div>
      <Panel title="Bidirectional voice translation workspace" action={<StatusBadge label={props.canUseVoice ? "Local demo translation mode" : "Read-only transcript"} />}>
        <div className="grid gap-4 xl:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-3">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">This is a simulated translation provider, not real medical AI translation. Review all text clinically.</div>
            <div className="flex flex-wrap gap-2">
              <button onClick={props.startListening} className="btn-primary" disabled={props.isListening || !props.canUseVoice}><Mic size={16} /> {props.isListening ? "Listening" : "Use microphone"}</button>
              <button onClick={props.stopListening} className="btn-secondary" disabled={!props.canUseVoice}><X size={16} /> Stop</button>
              <button onClick={() => props.submitVoiceText()} className="btn-secondary" disabled={!props.canUseVoice}><Languages size={16} /> Translate text</button>
            </div>
            <textarea value={props.manualText} onChange={(event) => props.setManualText(event.target.value)} className="input min-h-32" readOnly={!props.canUseVoice} />
            <div className="grid gap-2 text-sm md:grid-cols-2">
              <StatusLine label="Listening" value={props.isListening ? "Active" : "Idle"} />
              <StatusLine label="Speaking" value={props.isSpeaking ? "Playing audio" : "Idle"} />
              <StatusLine label="Connection" value="Browser/local adapter" />
              <StatusLine label="Status" value={props.voiceStatus} />
            </div>
          </div>
          <div className="max-h-[420px] space-y-3 overflow-auto pr-2 scrollbar-thin">
            {activeConsultation.transcript.map((message) => (
              <div key={message.id} className={cn("rounded-lg border p-3", message.speaker === "Patient" ? "border-teal-200 bg-teal-50" : "border-slate-200 bg-white")}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold">{message.speaker} • {message.sourceLanguage} to {message.targetLanguage}</p>
                  <button onClick={() => props.speakText(message.translatedText, message.targetLanguage)} className="btn-small"><Volume2 size={14} /> Replay</button>
                </div>
                <p className="mt-2 text-sm text-slate-600">Original: {message.originalText}</p>
                <p className="mt-1 text-sm font-semibold text-slate-950">Translated: {message.translatedText}</p>
              </div>
            ))}
          </div>
        </div>
      </Panel>
      <Panel title="Consultation documentation" action={props.canApprove ? <button onClick={props.generateSummary} className="btn-primary"><FileText size={16} /> Generate summary</button> : <StatusBadge label="Doctor approval required" />}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Patient"><input value={selectedPatient.name} readOnly className="input bg-slate-50" /></Field>
          <Field label="Doctor"><input value={selectedDoctor.name} readOnly className="input bg-slate-50" /></Field>
          <Field label="Recording consent"><select value={String(activeConsultation.consentRecording)} onChange={(event) => props.updateConsultation("consentRecording", event.target.value === "true")} className="input" disabled={!props.canApprove}><option value="false">No recording storage</option><option value="true">Consent granted</option></select></Field>
          <Field label="Recording status"><select value={String(activeConsultation.recording)} onChange={(event) => props.updateConsultation("recording", event.target.value === "true")} className="input" disabled={!props.canApprove}><option value="false">Stopped</option><option value="true">Recording with consent</option></select></Field>
          <Field label="Symptoms"><textarea value={activeConsultation.symptoms} onChange={(event) => props.updateConsultation("symptoms", event.target.value)} className="input min-h-24" readOnly={!props.canApprove} /></Field>
          <Field label="Observations"><textarea value={activeConsultation.observations} onChange={(event) => props.updateConsultation("observations", event.target.value)} className="input min-h-24" readOnly={!props.canApprove} /></Field>
          <Field label="Treatment plan"><textarea value={activeConsultation.treatmentPlan} onChange={(event) => props.updateConsultation("treatmentPlan", event.target.value)} className="input min-h-24" readOnly={!props.canApprove} /></Field>
          <Field label="Summary draft"><textarea value={activeConsultation.summary} onChange={(event) => props.updateConsultation("summary", event.target.value)} className="input min-h-24" readOnly={!props.canApprove} /></Field>
        </div>
        {props.canApprove && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => props.updateConsultation("status", "Draft")} className="btn-secondary">Save draft</button>
            <button onClick={() => { props.updateConsultation("approved", true); props.updateConsultation("status", "Approved"); }} className="btn-primary"><ShieldCheck size={16} /> Doctor approve final note</button>
          </div>
        )}
      </Panel>
    </div>
  );
}

function PrescriptionsView({ state, uploadPrescription, updatePrescription, addMedicationFromPrescription, canUpload, canApprove, canCreateMedication }: { state: DemoState; uploadPrescription: (fileName: string) => void; updatePrescription: (id: string, status: PrescriptionStatus) => void; addMedicationFromPrescription: (rx: Prescription) => void; canUpload: boolean; canApprove: boolean; canCreateMedication: boolean }) {
  return (
    <div className="space-y-4">
      {canUpload && (
        <Panel title="Upload prescription" action={<StatusBadge label="Assistant upload workflow" />}>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-teal-300 bg-teal-50 p-8 text-center">
            <Upload className="text-teal-700" />
            <span className="mt-2 font-bold">Upload photograph or PDF</span>
            <span className="text-sm text-slate-600">Demo OCR will extract realistic sample medicines.</span>
            <input type="file" accept="image/*,.pdf" className="hidden" onChange={(event) => uploadPrescription(event.target.files?.[0]?.name || "uploaded-prescription.pdf")} />
          </label>
        </Panel>
      )}
      <div className="grid gap-4 xl:grid-cols-2">
        {state.prescriptions.map((rx) => (
          <Panel key={rx.id} title={rx.fileName} action={<StatusBadge label={rx.status} />}>
            <p className="text-sm text-slate-600">{patientName(state, rx.patientId)} • {rx.fileType} • Uploaded {rx.uploadedAt}</p>
            <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{rx.extractionStatus}</p>
            <div className="mt-3 space-y-2">{rx.items.map((item) => <div key={item.id} className="rounded-lg border border-slate-200 p-3 text-sm"><p className="font-bold">{item.medicineName} {item.strength}</p><p>{item.dosage} • {item.frequency} • {item.duration}</p><p className="text-slate-600">{item.instructions}</p></div>)}</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {canApprove && <button onClick={() => updatePrescription(rx.id, "Approved")} className="btn-primary"><Check size={16} /> Doctor approve</button>}
              {canApprove && <button onClick={() => updatePrescription(rx.id, "Rejected")} className="btn-secondary"><X size={16} /> Reject</button>}
              {canCreateMedication && <button onClick={() => addMedicationFromPrescription(rx)} className="btn-secondary"><Pill size={16} /> Create schedules</button>}
              {!canApprove && !canCreateMedication && <span className="text-sm font-semibold text-slate-500">Verification is doctor-only.</span>}
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

function MedicationsView({ state, updateMedicationLog, canLog }: { state: DemoState; updateMedicationLog: (id: string, action: "taken" | "skipped") => void; canLog: boolean }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {state.medications.map((med) => {
        const patient = state.patients.find((item) => item.id === med.patientId) || state.patients[0];
        const total = med.adherence.taken + med.adherence.skipped + med.adherence.pending;
        const adherence = total ? Math.round((med.adherence.taken / total) * 100) : 0;
        return (
          <Panel key={med.id} title={med.medicineName} action={<StatusBadge label={med.verificationStatus} />}>
            <p className="text-sm text-slate-600">{patient.name} • {med.dosage} • {med.frequency} • {med.duration}</p>
            <p className="mt-2 text-sm">Reminder preview in {patient.preferredLanguage}: <span className="font-semibold">{reminderText(patient.preferredLanguage)}</span></p>
            <div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-teal-600" style={{ width: `${adherence}%` }} /></div>
            <p className="mt-1 text-xs text-slate-500">{adherence}% adherence • Taken {med.adherence.taken} • Skipped {med.adherence.skipped} • Pending {med.adherence.pending}</p>
            {canLog ? <div className="mt-3 flex flex-wrap gap-2"><button onClick={() => updateMedicationLog(med.id, "taken")} className="btn-primary"><Check size={16} /> Mark taken</button><button onClick={() => updateMedicationLog(med.id, "skipped")} className="btn-secondary"><SkipForward size={16} /> Mark skipped</button></div> : <p className="mt-3 text-sm font-semibold text-slate-500">Medication logs are patient-facing in this demo.</p>}
            <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">Safety note: missed reminders never suggest changing doses or taking double doses.</p>
          </Panel>
        );
      })}
    </div>
  );
}

function RecordsView({ state, shareDocument, canShare }: { state: DemoState; shareDocument: (id: string) => void; canShare: boolean }) {
  return (
    <Panel title="Medical records and sharing">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Document</th><th>Type</th><th>Patient</th><th>Uploaded</th><th>Uploaded by</th><th>Sharing</th><th>Action</th></tr></thead>
          <tbody>{state.documents.map((document) => <tr key={document.id} className="border-t border-slate-100"><td className="p-3 font-semibold">{document.name}</td><td>{document.type}</td><td>{patientName(state, document.patientId)}</td><td>{document.uploadedAt}</td><td>{document.uploadedBy}</td><td>{document.sharingStatus}</td><td>{canShare ? <button onClick={() => shareDocument(document.id)} className="btn-small"><ShieldCheck size={14} /> Share</button> : <span className="text-slate-500">Read only</span>}</td></tr>)}</tbody>
        </table>
      </div>
    </Panel>
  );
}

function StaffView({ role }: { role: Role }) {
  const permissions = [
    { role: "Owner", text: "Manage clinic settings, staff, and all analytics." },
    { role: "Doctor", text: "Review consultations, approve clinical notes, and verify prescriptions." },
    { role: "Receptionist", text: "Register patients, book appointments, and operate the queue." },
    { role: "Assistant", text: "Upload prescriptions and documents; cannot approve clinical medication instructions." },
    { role: "Patient", text: "View own records, prescriptions, appointments, and medication reminders." }
  ];
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      {doctors.map((doctor) => <Panel key={doctor.id} title={doctor.name}><p className="text-sm text-slate-600">{doctor.specialty}</p><p className="mt-2">{doctor.language} • {doctor.chamber} • {doctor.availability}</p></Panel>)}
      <Panel title="Current role permissions"><List items={permissions.map((item) => `${item.role}: ${item.text}`)} /><p className="mt-3 rounded-lg bg-teal-50 p-2 text-sm font-semibold text-teal-900">Previewing as {role}</p></Panel>
    </div>
  );
}

function SettingsView({ state, reset, canReset, role }: { state: DemoState; reset: () => void; canReset: boolean; role: Role }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="Demo configuration">
        <StatusLine label="App name" value="ArogyaVoice" />
        <StatusLine label="Demo mode" value="Enabled by default" />
        <StatusLine label="Translation provider" value="local-demo-adapter" />
        <StatusLine label="OCR provider" value="local-mock-ocr" />
        <StatusLine label="Current role scope" value={role} />
        <StatusLine label="Visible browser records" value={`${state.patients.length} patients, ${state.appointments.length} appointments`} />
        {canReset ? <button onClick={reset} className="btn-secondary mt-4">Reset browser demo data</button> : <p className="mt-4 text-sm font-semibold text-slate-500">Resetting demo data is owner-only.</p>}
      </Panel>
      <Panel title="Notifications">
        <List items={state.notifications.map((note) => `${note.title}: ${note.body}`)} />
      </Panel>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Users }) {
  return <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-500">{label}</p><Icon size={19} className="text-teal-700" /></div><p className="mt-3 text-3xl font-bold">{value}</p></div>;
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex min-h-8 items-center justify-between gap-3"><h2 className="text-base font-bold">{title}</h2>{action}</div>{children}</section>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-slate-700"><span>{label}</span><div className="mt-1">{children}</div>{error && <span className="mt-1 block text-xs text-red-600">{error}</span>}</label>;
}

function StatusBadge({ label }: { label: string }) {
  const color = label.includes("Approved") || label.includes("Completed") ? "bg-emerald-50 text-emerald-700" : label.includes("Cancelled") || label.includes("Rejected") ? "bg-red-50 text-red-700" : label.includes("Waiting") || label.includes("Pending") ? "bg-amber-50 text-amber-800" : "bg-teal-50 text-teal-800";
  return <span className={cn("inline-flex rounded-full px-2 py-1 text-xs font-bold", color)}>{label}</span>;
}

function StatusLine({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border border-slate-200 bg-slate-50 p-2"><p className="text-xs font-semibold uppercase text-slate-500">{label}</p><p className="text-sm font-semibold">{value}</p></div>;
}

function List({ items }: { items: string[] }) {
  return <div className="space-y-2">{items.length ? items.map((item) => <div key={item} className="rounded-lg border border-slate-100 bg-slate-50 p-2 text-sm">{item}</div>) : <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">No records yet.</p>}</div>;
}

function VoicePanel({ title, person, language, languageSetter, active, onActivate, latestOriginal, latestTranslated }: { title: string; person: string; language: string; languageSetter: (language: string) => void; active: boolean; onActivate: () => void; latestOriginal?: string; latestTranslated?: string }) {
  return (
    <Panel title={title} action={<button onClick={onActivate} className={cn("btn-small", active && "bg-teal-600 text-white")}>{active ? "Speaking side" : "Use side"}</button>}>
      <div className="grid gap-3 md:grid-cols-2">
        <StatusLine label="Identity" value={person} />
        <Field label="Preferred language"><select value={language} onChange={(event) => languageSetter(event.target.value)} className="input">{languages.map((item) => <option key={item}>{item}</option>)}</select></Field>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs font-bold uppercase text-slate-500">Original speech transcript</p><p className="mt-2 text-sm">{latestOriginal || "No speech captured yet."}</p></div>
        <div className="rounded-lg bg-teal-50 p-3"><p className="text-xs font-bold uppercase text-teal-800">Translated response</p><p className="mt-2 text-sm">{latestTranslated || "Translation will appear here."}</p></div>
      </div>
    </Panel>
  );
}

function PatientTab({ tab, state, patient }: { tab: string; state: DemoState; patient: Patient }) {
  if (tab === "Overview") return <div className="grid gap-2 text-sm md:grid-cols-2"><StatusLine label="Phone" value={patient.phone} /><StatusLine label="Language" value={patient.preferredLanguage} /><StatusLine label="Doctor" value={doctorName(patient.assignedDoctorId)} /><StatusLine label="Address" value={patient.address} /></div>;
  if (tab === "Consultations") return <List items={state.consultations.filter((item) => item.patientId === patient.id).map((item) => `${item.date} • ${item.status} • ${item.summary}`)} />;
  if (tab === "Prescriptions") return <List items={state.prescriptions.filter((item) => item.patientId === patient.id).map((item) => `${item.fileName} • ${item.status}`)} />;
  if (tab === "Medical Documents") return <List items={state.documents.filter((item) => item.patientId === patient.id).map((item) => `${item.name} • ${item.type} • ${item.sharingStatus}`)} />;
  if (tab === "Medications") return <List items={state.medications.filter((item) => item.patientId === patient.id).map((item) => `${item.medicineName} • ${item.frequency} • ${item.reminderTimes.join(", ")}`)} />;
  return <List items={state.appointments.filter((item) => item.patientId === patient.id).map((item) => `${item.date} ${item.time} • ${item.type} • ${item.status}`)} />;
}

function patientName(state: DemoState, id: string) {
  return state.patients.find((patient) => patient.id === id)?.name || "Unknown patient";
}

function doctorName(id: string) {
  return doctors.find((doctor) => doctor.id === id)?.name || "Unknown doctor";
}

function latestFor(consultation: Consultation, speaker: "Patient" | "Doctor") {
  return [...consultation.transcript].reverse().find((item) => item.speaker === speaker);
}

function waitingDuration(checkedInAt: string) {
  const [hour, minute] = checkedInAt.split(":").map(Number);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return "Just now";
  const checked = hour * 60 + minute;
  const current = 11 * 60 + 5;
  return `${Math.max(0, current - checked)} min`;
}

function languageCode(language: string) {
  return ({ Bengali: "bn-IN", Hindi: "hi-IN", English: "en-IN", Tamil: "ta-IN", Telugu: "te-IN", Marathi: "mr-IN" } as Record<string, string>)[language] || "en-IN";
}

function roleOverviewTitle(role: Role) {
  return ({
    Owner: "Clinic Overview",
    Doctor: "Doctor Overview",
    Receptionist: "Front Desk Overview",
    Assistant: "Assistant Workspace",
    Patient: "My Health Overview"
  } as Record<Role, string>)[role];
}

function reminderText(language: string) {
  return ({
    Bengali: "আপনার প্রেসক্রাইব করা ওষুধ খাওয়ার সময় হয়েছে।",
    Hindi: "आपकी निर्धारित दवा लेने का समय हो गया है।",
    Tamil: "உங்கள் மருந்தை எடுத்துக்கொள்ள நேரம் ஆகிவிட்டது.",
    Telugu: "మీకు సూచించిన మందు తీసుకునే సమయం వచ్చింది.",
    Marathi: "आपली निर्धारित औषध घेण्याची वेळ झाली आहे.",
    English: "It is time to take your prescribed medicine."
  } as Record<string, string>)[language] || "It is time to take your prescribed medicine.";
}
