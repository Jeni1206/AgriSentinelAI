import { useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { getSpeechRecognitionClass } from "../lib/speech";

interface VoiceMicButtonProps {
  onTranscript: (text: string) => void;
  onError?: (message: string) => void;
  className?: string;
  title?: string;
}

export function VoiceMicButton({ onTranscript, onError, className = "", title }: VoiceMicButtonProps) {
  const { lang, t } = useLanguage();
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const toggleListen = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRec = getSpeechRecognitionClass();
    if (!SpeechRec) {
      onError?.(t.voice.unsupported);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = lang === "ta" ? "ta-IN" : "en-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        onTranscript(transcript);
      }
    };

    rec.onerror = (event: any) => {
      setListening(false);
      if (event.error === "not-allowed") {
        onError?.("Microphone access denied. Please allow mic permissions in your browser.");
      } else if (event.error !== "aborted" && event.error !== "no-speech") {
        onError?.(`Voice recognition error: ${event.error}`);
      }
    };

    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <button
      type="button"
      onClick={toggleListen}
      title={title || (listening ? t.voice.listening : t.voice.dictate)}
      className={`inline-flex items-center justify-center rounded-lg border p-2 transition ${
        listening
          ? "border-red-400 bg-red-50 text-red-600 animate-pulse ring-2 ring-red-400/30"
          : "border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 hover:border-emerald-300 hover:text-agri-700"
      } ${className}`}
    >
      {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
    </button>
  );
}
