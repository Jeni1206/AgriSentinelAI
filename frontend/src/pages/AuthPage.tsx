import { useState, FormEvent } from "react";
import { Sprout, ShieldCheck, CloudRain, Activity, Languages, Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export function AuthPage() {
  const { login, register } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [farmName, setFarmName] = useState("");
  const [location, setLocation] = useState("Coimbatore, Tamil Nadu");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({
          name,
          email,
          password,
          farm_name: farmName,
          location,
          preferred_language: lang,
        });
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F4F7F4]">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#0B2B1C] p-12 text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute -left-24 -bottom-24 h-80 w-80 rounded-full bg-lime-400/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-agri-600 text-agri-950 shadow-lg">
            <Sprout className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">{t.brand}</h1>
            <p className="text-xs text-emerald-300/80">{t.tagline}</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            {lang === "en"
              ? "Intelligent monitoring for healthier harvests."
              : "வளமான அறுவடைக்கான நுண்ணறிவு பயிர் கண்காணிப்பு."}
          </h2>
          <p className="text-emerald-100/80 text-sm leading-relaxed">
            {lang === "en"
              ? "Combine PlantVillage deep learning compatibility, OpenCV lesion severity scoring, visual attention heatmaps, farm plot tracking, and live Open-Meteo disease risk intelligence in English and Tamil."
              : "PlantVillage ஆழமான கற்றல், OpenCV இலைப் பாதிப்பு அளவீடு, வெப்பப்பட விளக்கங்கள் மற்றும் நேரடி வானிலை நோய் அபாய எச்சரிக்கைகள் — தமிழ் மற்றும் ஆங்கிலத்தில்."}
          </p>

          <div className="grid gap-3 pt-2">
            {[
              { icon: Activity, text: lang === "en" ? "39-class CNN ready + OpenCV lesion severity" : "39 வகை CNN + OpenCV பாதிப்பு அளவீடு" },
              { icon: CloudRain, text: lang === "en" ? "Live Open-Meteo weather disease pressure" : "நேரடி Open-Meteo வானிலை நோய் அபாயம்" },
              { icon: ShieldCheck, text: lang === "en" ? "Private farmer accounts & SQLite history" : "பாதுகாப்பான விவசாயி கணக்கு & தரவுத்தளம்" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-sm text-emerald-50">
                <item.icon className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-xs text-emerald-300/60">
          AgriSentinel AI v2.0 • Transparent, Evidence-Driven Agritech
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-agri-700 text-white">
                <Sprout className="h-5 w-5" />
              </div>
              <span className="font-bold text-slate-900">{t.brand}</span>
            </div>
            <button
              onClick={toggleLang}
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-emerald-50"
            >
              <Languages className="h-3.5 w-3.5 text-agri-700" />
              {lang === "en" ? "தமிழ்" : "English"}
            </button>
          </div>

          <div className="glass-panel rounded-2xl p-7 sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900">
              {isRegister ? t.auth.createAccount : t.auth.welcomeBack}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {isRegister ? t.auth.subtitleRegister : t.auth.subtitleLogin}
            </p>

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isRegister && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t.auth.name}</label>
                  <input
                    className="input-field"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="e.g., Murugan S"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t.auth.email}</label>
                <input
                  type="email"
                  className="input-field"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="farmer@example.com"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t.auth.password}</label>
                <input
                  type="password"
                  className="input-field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="••••••"
                />
              </div>

              {isRegister && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t.auth.farmName}</label>
                    <input
                      className="input-field"
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      placeholder="Green Valley Farm"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t.auth.location}</label>
                    <input
                      className="input-field"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3 mt-2">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {isRegister ? t.auth.register : t.auth.signIn}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError(null);
                }}
                className="text-xs font-semibold text-agri-700 hover:underline"
              >
                {isRegister ? t.auth.switchToLogin : t.auth.switchToRegister}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
