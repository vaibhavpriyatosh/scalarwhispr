export type TranslationRequest = {
  text: string;
  sourceLanguage: string;
  targetLanguage: string;
};

export type TranslationResult = TranslationRequest & {
  translatedText: string;
  provider: "local-demo-adapter";
  warning: string;
};

const demoMemory: Record<string, Record<string, string>> = {
  Bengali: {
    "আমার তিন দিন ধরে জ্বর এবং মাথাব্যথা হচ্ছে।": "मुझे तीन दिनों से बुखार और सिरदर्द है।",
    "আমার কাশি নেই কিন্তু শরীর ব্যথা করছে।": "मुझे खांसी नहीं है लेकिन शरीर में दर्द है।"
  },
  Hindi: {
    "आपको बुखार कब से है? क्या आपको खांसी भी है?": "আপনার জ্বর কবে থেকে? আপনার কি কাশিও আছে?"
  }
};

export function translateWithLocalDemoAdapter(request: TranslationRequest): TranslationResult {
  return {
    ...request,
    translatedText: demoMemory[request.sourceLanguage]?.[request.text] ?? `[Demo ${request.sourceLanguage} to ${request.targetLanguage}] ${request.text}`,
    provider: "local-demo-adapter",
    warning: "Demo translation only. Do not treat as clinically verified AI output."
  };
}
