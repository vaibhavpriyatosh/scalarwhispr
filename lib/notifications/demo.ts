export function medicationReminderMessage(language: string) {
  return ({
    Bengali: "আপনার প্রেসক্রাইব করা ওষুধ খাওয়ার সময় হয়েছে।",
    Hindi: "आपकी निर्धारित दवा लेने का समय हो गया है।",
    Tamil: "உங்கள் மருந்தை எடுத்துக்கொள்ள நேரம் ஆகிவிட்டது.",
    Telugu: "మీకు సూచించిన మందు తీసుకునే సమయం వచ్చింది.",
    Marathi: "आपली निर्धारित औषध घेण्याची वेळ झाली आहे.",
    English: "It is time to take your prescribed medicine."
  } as Record<string, string>)[language] || "It is time to take your prescribed medicine.";
}
