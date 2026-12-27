import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, MicOff, Volume2, VolumeX, X, Sparkles, AlertCircle } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { api } from "../lib/api";
import { getSpeechRecognitionClass, speakText, stopSpeaking } from "../lib/speech";

export function VoiceAssistant() {
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<any>(null);

  const handleCommand = async (spoken: string) => {
    setTranscript(spoken);
    setError(null);
    try {
      const res = await api.interpretVoice(spoken, lang);
      let activeLang = lang;
      if (res.language_switch) {
        setLang(res.language_switch);
        activeLang = res.language_switch;
      }
      const spokenMsg = activeLang === "ta" ? res.spoken_reply_ta : res.spoken_reply;
      setReply(spokenMsg);
      setSpeaking(true);
      speakText(spokenMsg, activeLang, () => setSpeaking(false));

      if (res.route) {
        navigate(res.route);
      }
    } catch (err: any) {
      setError(err.message || "Could not interpret voice command.");
    }
  };

  const startListening = () => {
    setError(null);
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRec = getSpeechRecognitionClass();
    if (!SpeechRec) {
      setError(t.voice.unsupported);
      return;
    }

    stopSpeaking();
    setSpeaking(false);

    const rec = new SpeechRec();
    rec.lang = lang === "ta" ? "ta-IN" : "en-IN";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.continuous = false;

    let finalTranscript = "";
    let lastInterim = "";
    let handled = false;

    rec.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += piece;
        } else {
          interim += piece;
        }
      }
      lastInterim = interim;
      setTranscript((finalTranscript || interim).trim());
      if (finalTranscript.trim() && !handled) {
        handled = true;
        handleCommand(finalTranscript.trim());
      }
    };

    rec.onerror = (event: any) => {
      setListening(false);
      if (event.error === "not-allowed") {
        setError("Microphone access denied. Please allow mic permissions in browser settings.");
      } else if (event.error !== "aborted" && event.error !== "no-speech") {
        setError(`Voice error: ${event.error}`);
      }
    };

    rec.onend = () => {
      setListening(false);
      if (!handled && (finalTranscript.trim() || lastInterim.trim())) {
        handled = true;
        handleCommand((finalTranscript || lastInterim).trim());
      }
    };

    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleClose = () => {
    if (recRef.current && listening) {
      recRef.current.stop();
    }
    stopSpeaking();
    setSpeaking(false);
    setListening(false);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold shadow-sm transition ${
          listening
            ? "border-red-400 bg-red-50 text-red-700 animate-pulse"
            : "border-emerald-200 bg-emerald-50 text-agri-800 hover:bg-emerald-100"
        }`}
      >
        <Mic className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{t.voice.assistantBtn}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={handleClose}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-emerald-950/10 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-agri-700">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{t.voice.assistantBtn}</h3>
                  <div className="text-[11px] text-slate-500">
                    {lang === "ta" ? "தமிழ் (ta-IN) குரல் அங்கீகாரம்" : "English (en-IN) Voice Recognition"}
                  </div>
                </div>
              </div>
              <button onClick={handleClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-col items-center py-4 space-y-4">
              <button
                type="button"
                onClick={startListening}
                className={`flex h-20 w-20 items-center justify-center rounded-full shadow-lg transition ${
                  listening
                    ? "bg-red-600 text-white animate-pulse ring-8 ring-red-100"
                    : "bg-agri-700 text-white hover:bg-agri-800 ring-8 ring-emerald-50"
                }`}
              >
                {listening ? <MicOff className="h-8 w-8" /> : <Mic className="h-8 w-8" />}
              </button>
              <div className="text-xs font-semibold text-slate-700">
                {listening ? t.voice.listening : t.voice.tapToSpeak}
              </div>
              <p className="text-[11px] text-center text-slate-400 max-w-xs leading-relaxed">
                {t.voice.hint}
              </p>
            </div>

            {transcript && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-400">{t.voice.youSaid}</div>
                <div className="text-sm font-medium text-slate-900">“{transcript}”</div>
              </div>
            )}

            {reply && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-emerald-700">{t.voice.replyLabel}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (speaking) {
                        stopSpeaking();
                        setSpeaking(false);
                      } else {
                        setSpeaking(true);
                        speakText(reply, lang, () => setSpeaking(false));
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-agri-800 hover:underline"
                  >
                    {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                    {speaking ? t.voice.stopSpeaking : t.voice.speakResult}
                  </button>
                </div>
                <div className="text-xs text-emerald-950 leading-relaxed">{reply}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
