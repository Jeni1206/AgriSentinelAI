import { useState, useRef, useEffect, DragEvent, ChangeEvent } from "react";
import { Link } from "react-router-dom";
import {
  Upload,
  ScanLine,
  RotateCcw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  Info,
  ShieldCheck,
  Leaf,
  Sparkles,
  Volume2,
  VolumeX,
  Stethoscope,
  Sprout,
  Printer,
  BookOpen,
  AlertTriangle,
} from "lucide-react";
import { api, FarmPlot, ScanRecord } from "../lib/api";
import { useLanguage } from "../context/LanguageContext";
import { SeverityBadge } from "../components/SeverityBadge";
import { isSpeechSynthesisSupported, speakText, stopSpeaking } from "../lib/speech";

interface CvAdvisory {
  summary: string;
  summaryTa: string;
  causes: string[];
  causesTa: string[];
  solve: string[];
  solveTa: string[];
  organic: string[];
  organicTa: string[];
  prevent: string[];
  preventTa: string[];
  nextStep: string;
  nextStepTa: string;
}

function getCvAdvisory(severityLevel: string, affectedPct: number): CvAdvisory {
  const level = (severityLevel || "").toLowerCase();

  if (level.includes("healthy") || level === "none" || affectedPct < 4) {
    return {
      summary:
        "Foliage looks healthy with strong green chlorophyll coverage and minimal discoloration.",
      summaryTa:
        "இலைகள் நல்ல பசுமை நிறத்துடனும் குறைந்த அளவு நிறமாற்றத்துடனும் ஆரோக்கியமாக உள்ளன.",
      causes: [
        "No significant fungal, bacterial, or pest lesion signatures detected.",
        "Minor spots under 4% are commonly natural aging, dust, or mild sun scorch.",
      ],
      causesTa: [
        "குறிப்பிடத்தக்க பூஞ்சை, பாக்டீரியா அல்லது பூச்சி சேதம் எதுவும் காணப்படவில்லை.",
        "4%-க்கும் குறைவான சிறு புள்ளிகள் இயற்கையான வயது மாற்றம் அல்லது வெயில் தாக்கமாக இருக்கலாம்.",
      ],
      solve: [
        "No chemical spray is required at this time.",
        "Continue routine weekly scouting of both upper and lower leaf surfaces.",
        "Maintain balanced NPK fertilization and steady root-zone moisture.",
      ],
      solveTa: [
        "தற்போது எவ்வித ரசாயன மருந்தும் தெளிக்கத் தேவையில்லை.",
        "வாரத்திற்கு ஒருமுறை இலையின் மேல் மற்றும் கீழ் பகுதியை தொடர்ந்து கண்காணிக்கவும்.",
        "சமச்சீர் உரமிடுதல் மற்றும் சரியான ஈரப்பதத்தை பராமரிக்கவும்.",
      ],
      organic: [
        "Apply diluted neem oil (3 ml/L) every 15–20 days as a preventive shield against mites and aphids.",
        "Use compost tea or Trichoderma viride soil drench to strengthen root immunity.",
      ],
      organicTa: [
        "பூச்சிகளைத் தடுக்க 15–20 நாட்களுக்கு ஒருமுறை வேப்ப எண்ணெய் (3 மி.லி/லி) தெளிக்கவும்.",
        "வேர் ஆரோக்கியத்திற்கு டிரைக்கோடெர்மா விரிடி அல்லது இயற்கை உரம் பயன்படுத்தவும்.",
      ],
      prevent: [
        "Water plants at the base in the early morning so leaves stay dry overnight.",
        "Ensure adequate plant spacing for strong sunlight and airflow.",
        "Keep beds free of weeds and fallen decaying leaves.",
        "Sanitize pruning tools between plots to avoid cross-contamination.",
      ],
      preventTa: [
        "காலை நேரத்தில் இலைகள் நனையாமல் வேர்பகுதியில் மட்டுமே நீர் ஊற்றவும்.",
        "நல்ல காற்றோட்டம் மற்றும் சூரிய ஒளி கிடைக்க சரியான இடைவெளியில் நடவு செய்யவும்.",
        "களைகள் மற்றும் காய்ந்த இலைகளை அகற்றி வயலை சுத்தமாக வைக்கவும்.",
        "கத்தரிக்கும் கருவிகளை சுத்தப்படுத்திய பிறகே அடுத்த செடியில் பயன்படுத்தவும்.",
      ],
      nextStep: "Keep monitoring weekly and re-scan if new spots or yellowing appear.",
      nextStepTa: "வாரம் ஒருமுறை கண்காணிக்கவும்; புதிய புள்ளிகள் தோன்றினால் மீண்டும் ஸ்கேன் செய்யவும்.",
    };
  }

  if (level.includes("mild") || level.includes("low") || affectedPct < 10) {
    return {
      summary:
        "Early-stage leaf stress or mild discoloration detected. Acting now can easily stop spread before yield is affected.",
      summaryTa:
        "ஆரம்ப நிலை இலை அழுத்தம் அல்லது லேசான நிறமாற்றம் கண்டறியப்பட்டுள்ளது. இப்போது நடவடிக்கை எடுத்தால் பரவுவதை எளிதில் தடுக்கலாம்.",
      causes: [
        "Early fungal leaf spot / blight onset triggered by humidity or leaf wetness.",
        "Possible mild nutrient deficiency (Nitrogen, Magnesium, or Potassium) or sap-sucking pests.",
        "Stress from irregular watering or poor canopy airflow.",
      ],
      causesTa: [
        "ஈரப்பதம் அல்லது இலை ஈரம் காரணமாக ஆரம்ப நிலை பூஞ்சை புள்ளிகள்.",
        "சிறு ஊட்டச்சத்து குறைபாடு அல்லது சாறு உறிஞ்சும் பூச்சிகளின் தாக்கம்.",
        "ஒழுங்கற்ற நீர்ப்பாசனம் அல்லது குறைந்த காற்றோட்டம்.",
      ],
      solve: [
        "Carefully prune and remove only the visibly spotted or yellowing lower leaves.",
        "Check leaf undersides for mites, whiteflies, aphids, or fungal spores.",
        "Pause overhead sprinkler watering immediately and switch to base/drip irrigation.",
        "Re-scan a leaf from the same plant in 3–5 days to track whether affected area is shrinking.",
      ],
      solveTa: [
        "புள்ளிகள் அல்லது மஞ்சள் நிறம் உள்ள கீழ் இலைகளை மட்டும் கவனமாக வெட்டி அகற்றவும்.",
        "இலையின் அடிப்பகுதியில் சிலந்தி, வெள்ளை ஈ அல்லது பூஞ்சை உள்ளதா எனப் பார்க்கவும்.",
        "மேல் தெளிப்பு நீர்ப்பாசனத்தை நிறுத்தி சொட்டு/வேர் நீர்ப்பாசனம் செய்யவும்.",
        "3–5 நாட்களில் அதே செடியின் இலையை மீண்டும் ஸ்கேன் செய்து முன்னேற்றத்தை சரிபார்க்கவும்.",
      ],
      organic: [
        "Spray cold-pressed neem oil (5 ml/L) with a few drops of mild soap in the evening.",
        "Apply Pseudomonas fluorescens (10 g/L) or Trichoderma bio-fungicide for early disease suppression.",
        "Use garlic–ginger–chili extract if small sucking pests are present.",
      ],
      organicTa: [
        "மாலை நேரத்தில் வேப்ப எண்ணெய் (5 மி.லி/லி) மற்றும் சிறிது சோப்பு நீர் கலந்து தெளிக்கவும்.",
        "ஆரம்பகட்ட நோய் கட்டுப்பாட்டிற்கு சூடோமோனாஸ் (10 கி/லி) அல்லது டிரைக்கோடெர்மா தெளிக்கவும்.",
        "சாறு உறிஞ்சும் பூச்சிகள் இருந்தால் இஞ்சி-பூண்டு-மிளகாய் கரைசல் பயன்படுத்தவும்.",
      ],
      prevent: [
        "Thin crowded branches to reduce trapped humidity around the canopy.",
        "Apply balanced micronutrients (especially Potassium and Calcium) to boost leaf cell walls.",
        "Mulch around the base to prevent soil-borne fungal spores splashing onto leaves during rain.",
        "Remove fallen infected leaves from the field and dispose away from compost.",
      ],
      preventTa: [
        "அடர்த்தியான கிளைகளை கத்தரித்து காற்றோட்டத்தை அதிகரிக்கவும்.",
        "இலை வலிமையை அதிகரிக்க சமச்சீர் நுண்ணூட்டச் சத்துக்களை வழங்கவும்.",
        "மழை நீர் மூலம் மண் பூஞ்சை தெறிக்காமல் இருக்க அடிப்பகுதியில் மூடாக்கு (Mulch) இடவும்.",
        "உதிர்ந்த பாதித்த இலைகளை வயலில் இருந்து அகற்றவும்.",
      ],
      nextStep: "Compare with the Crop Disease Library below to confirm visual symptoms.",
      nextStepTa: "அறிகுறிகளை உறுதி செய்ய கீழே உள்ள பயிர் நோய் நூலகத்துடன் ஒப்பிட்டுப் பார்க்கவும்.",
    };
  }

  return {
    summary:
      "Significant discoloration / lesion damage detected on leaf tissue. Immediate isolation and targeted treatment are recommended to protect neighboring crops.",
    summaryTa:
      "இலையில் குறிப்பிடத்தக்க நிறமாற்றம் / சேதம் கண்டறியப்பட்டுள்ளது. அருகிலுள்ள பயிர்களைப் பாதுகாக்க உடனடியாக தனிமைப்படுத்தி சிகிச்சை அளிக்கவும்.",
    causes: [
      "Active fungal or bacterial infection (e.g., blight, leaf spot, rust, or powdery mildew).",
      "Secondary pest feeding damage (spider mites, leaf miners, or whitefly-transmitted virus).",
      "Favorable weather conditions (high humidity, dew, or splash rain) accelerating lesion spread.",
    ],
    causesTa: [
      "தீவிரமான பூஞ்சை அல்லது பாக்டீரியா தொற்று (கருகல், இலைப்புள்ளி, துரு அல்லது சாம்பல் நோய்).",
      "பூச்சிகளின் தாக்கம் (சிலந்திப்பேன், இலைத்துளைப்பான் அல்லது வெள்ளை ஈ பரப்பும் வைரஸ்).",
      "அதிக ஈரப்பதம், பனி மற்றும் மழை காரணமாக நோய் வேகமாகப் பரவியிருக்கலாம்.",
    ],
    solve: [
      "Immediately prune and bag heavily damaged leaves — do NOT leave them on the soil.",
      "Isolate severely infected plants if grown in pots or high-density greenhouse rows.",
      "Apply an appropriate broad-spectrum fungicide (e.g., Copper oxychloride, Mancozeb, or Azoxystrobin) per label dosage — or consult local agri-officer before spraying.",
      "Avoid working in the field when foliage is wet to stop mechanical spread on hands and tools.",
      "Re-scan after 5–7 days of treatment to verify stabilization and new healthy growth.",
    ],
    solveTa: [
      "அதிகம் பாதிக்கப்பட்ட இலைகளை உடனடியாக வெட்டி பையில் போட்டு அப்புறப்படுத்தவும் — மண்ணில் விட வேண்டாம்.",
      "தொற்று அதிகமுள்ள செடிகளை மற்ற செடிகளிலிருந்து தனிமைப்படுத்தவும்.",
      "பொருத்தமான பூஞ்சாணக் கொல்லி (காப்பர் ஆக்ஸிகுளோரைடு / மேன்கோசெப்) அளவுப்படி தெளிக்கவும் அல்லது வேளாண் அதிகாரியை அணுகவும்.",
      "இலைகள் ஈரமாக இருக்கும்போது வயலில் வேலை செய்வதைத் தவிர்க்கவும்.",
      "சிகிச்சைக்குப் பிறகு 5–7 நாட்களில் மீண்டும் ஸ்கேன் செய்து முன்னேற்றத்தை சரிபார்க்கவும்.",
    ],
    organic: [
      "Spray neem oil (5 ml/L) combined with wettable sulfur (2 g/L) during cool evening hours (avoid on extreme hot sun).",
      "Apply Pseudomonas fluorescens + Trichoderma viride foliar spray to curb fungal spread naturally.",
      "For powdery patches, use baking soda solution (1 tsp + few drops mild soap per liter of water).",
    ],
    organicTa: [
      "குளிர்ச்சியான மாலை நேரத்தில் வேப்ப எண்ணெய் (5 மி.லி/லி) தெளிக்கவும் (கடுமையான வெயிலில் தவிர்க்கவும்).",
      "பூஞ்சை பரவலைத் தடுக்க சூடோமோனாஸ் மற்றும் டிரைக்கோடெர்மா உயிர் மருந்துகளைத் தெளிக்கவும்.",
      "வெள்ளை சாம்பல் போன்ற புள்ளிகளுக்கு சமையல் சோடா கரைசல் பயன்படுத்தலாம்.",
    ],
    prevent: [
      "Check Live Weather Risk tab daily — spray protectants BEFORE forecast rain or humid spells.",
      "Adopt strict crop rotation (avoid planting the same crop family in the same plot next season).",
      "Disinfect scissors, knives, and gloves with diluted bleach or soap solution after pruning.",
      "Use certified disease-resistant hybrid seeds/seedlings for the next planting cycle.",
    ],
    preventTa: [
      "நேரடி வானிலை அபாயப் பக்கத்தை தினமும் பார்த்து, மழைக்கு முன்பே தடுப்பு நடவடிக்கை எடுக்கவும்.",
      "அடுத்த பருவத்தில் ஒரே பயிரை மீண்டும் நடாமல் பயிர் சுழற்சியை (Crop Rotation) பின்பற்றவும்.",
      "கத்தரிக்கோல் மற்றும் கருவிகளை சோப்பு/கிருமிநாசினி கொண்டு சுத்தப்படுத்தவும்.",
      "அடுத்த நடவுக்கு நோய் எதிர்ப்பு சக்தி கொண்ட சான்றளிக்கப்பட்ட விதைகளைத் தேர்வு செய்யவும்.",
    ],
    nextStep:
      "Check the Weather Risk dashboard and contact your nearest Krishi Vigyan Kendra (KVK) / agricultural officer if lesions spread across more than 25% of the plot.",
    nextStepTa:
      "வானிலை அபாயப் பக்கத்தைப் பார்க்கவும்; வயலில் 25%-க்கும் மேல் பரவினால் அருகிலுள்ள வேளாண் அறிவியல் மையத்தை (KVK) அணுகவும்.",
  };
}

export function ScanPage() {
  const { lang, t } = useLanguage();
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [selectedPlotId, setSelectedPlotId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.listPlots().then((r) => setPlots(r.plots)).catch(() => {});
    return () => {
      stopSpeaking();
    };
  }, []);

  const pickFile = (f: File) => {
    if (!f.type.startsWith("image/")) {
      setError("Please select a valid image file (JPG, PNG, WEBP).");
      return;
    }
    setError(null);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length > 0) {
      pickFile(e.dataTransfer.files[0]);
    }
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      pickFile(e.target.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    setError(null);
    setFeedbackMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      if (selectedPlotId) fd.append("plot_id", selectedPlotId);
      if (notes.trim()) fd.append("notes", notes.trim());
      const res = await api.analyzeLeaf(fd);
      setResult(res);
    } catch (err: any) {
      setError(err.message || "Analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFeedback = async (fb: "correct" | "incorrect") => {
    if (!result) return;
    try {
      const updated = await api.submitFeedback(result.id, fb);
      setResult(updated);
      setFeedbackMsg(t.scan.savedFeedback);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleReset = () => {
    stopSpeaking();
    setSpeaking(false);
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setNotes("");
    setFeedbackMsg(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleToggleSpeak = () => {
    if (!result) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    const advisory = getCvAdvisory(result.severity_level, result.affected_area_pct);
    const parts: string[] = [];

    if (result.disease_details) {
      if (lang === "ta") {
        parts.push(`${result.disease_details.name_ta}.`);
        parts.push(`பசுமை ஆரோக்கியம் ${result.green_health_score} சதவீதம். பாதிக்கப்பட்ட பகுதி ${result.affected_area_pct} சதவீதம்.`);
        parts.push(result.disease_details.description_ta);
      } else {
        parts.push(`Detected ${result.disease_details.name}.`);
        parts.push(`Green health score is ${result.green_health_score} percent, with ${result.affected_area_pct} percent affected area.`);
        parts.push(result.disease_details.description);
        if (result.disease_details.treatment.length > 0) {
          parts.push(`Recommended treatment: ${result.disease_details.treatment.slice(0, 2).join(", ")}.`);
        }
        if (result.disease_details.prevention.length > 0) {
          parts.push(`Prevention: ${result.disease_details.prevention.slice(0, 2).join(", ")}.`);
        }
      }
    } else {
      if (lang === "ta") {
        parts.push(`இலை திசு பகுப்பாய்வு முடிவு. பசுமை ஆரோக்கியம் ${result.green_health_score} சதவீதம். பாதிக்கப்பட்ட பகுதி ${result.affected_area_pct} சதவீதம். தீவிரம் ${result.severity_level}.`);
        parts.push(advisory.summaryTa);
        parts.push(`தீர்வு: ${advisory.solveTa.slice(0, 2).join(" ")}`);
        parts.push(`தடுப்பு முறை: ${advisory.preventTa.slice(0, 2).join(" ")}`);
      } else {
        parts.push(`Leaf tissue analysis complete. Green health score is ${result.green_health_score} percent. Discolored or affected area is ${result.affected_area_pct} percent. Severity level is ${result.severity_level}.`);
        parts.push(advisory.summary);
        parts.push(`How to solve: ${advisory.solve.slice(0, 2).join(" ")}`);
        parts.push(`How to prevent: ${advisory.prevent.slice(0, 2).join(" ")}`);
      }
    }

    setSpeaking(true);
    speakText(parts.join(" "), lang, () => setSpeaking(false));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t.scan.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{t.scan.subtitle}</p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!result ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 glass-panel rounded-2xl p-6">
            {!previewUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 text-center transition ${
                  dragging
                    ? "border-agri-600 bg-emerald-50/70 scale-[1.01]"
                    : "border-slate-300 bg-slate-50/60 hover:border-agri-500"
                }`}
              >
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-agri-700">
                  <Upload className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{t.scan.dropTitle}</h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm">{t.scan.dropHint}</p>
                <button type="button" onClick={() => fileRef.current?.click()} className="btn-primary mt-5">
                  {t.scan.chooseFile}
                </button>
                <input ref={fileRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950/5">
                  <img src={previewUrl} alt="Selected leaf" className="max-h-96 w-full object-contain" />
                </div>
                <div className="flex flex-wrap gap-3">
                  <button onClick={handleAnalyze} disabled={analyzing} className="btn-primary flex-1 py-3">
                    {analyzing ? <Loader2 className="h-4.5 w-4.5 animate-spin" /> : <ScanLine className="h-4.5 w-4.5" />}
                    {analyzing ? t.scan.analyzing : t.scan.analyzeBtn}
                  </button>
                  <button onClick={handleReset} disabled={analyzing} className="btn-secondary">
                    <RotateCcw className="h-4 w-4" />
                    {t.common.cancel}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-4 h-fit">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                {t.scan.plotLabel} <span className="text-slate-400">({t.common.optional})</span>
              </label>
              <select
                className="input-field"
                value={selectedPlotId}
                onChange={(e) => setSelectedPlotId(e.target.value)}
              >
                <option value="">—</option>
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.crop_type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">{t.scan.notesLabel}</label>
              <textarea
                rows={4}
                className="input-field resize-none"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.scan.notesPlaceholder}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Transparent CV-Only Banner when CNN isn't loaded */}
          {!result.model_used && (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
              <Info className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
              <div className="text-xs leading-relaxed space-y-1">
                <div className="font-bold text-sm">{t.scan.cvNoticeTitle}</div>
                <p>{t.scan.cvNoticeBody}</p>
              </div>
            </div>
          )}

          {/* Header Summary Card */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    {result.disease_details
                      ? lang === "ta"
                        ? result.disease_details.name_ta
                        : result.disease_details.name
                      : lang === "ta"
                      ? "இலை திசு ஆரோக்கிய பகுப்பாய்வு"
                      : "Leaf Tissue Health Analysis"}
                  </h2>
                  <SeverityBadge level={result.severity_level} />
                </div>
                <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                  <span>{t.scan.qualityNote}: <strong className="text-slate-700">{result.image_quality_note}</strong></span>
                  <span>• Method: <strong className="text-slate-700">{result.explanation_method}</strong></span>
                  {result.plot_name && <span>• Plot: <strong className="text-slate-700">{result.plot_name}</strong></span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                {isSpeechSynthesisSupported() && (
                  <button
                    onClick={handleToggleSpeak}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      speaking
                        ? "border-red-300 bg-red-50 text-red-700 hover:bg-red-100"
                        : "border-emerald-200 bg-emerald-50 text-agri-800 hover:bg-emerald-100"
                    }`}
                  >
                    {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    {speaking ? t.voice.stopSpeaking : lang === "ta" ? "ஆலோசனையைக் கேட்க" : "Listen to Advice"}
                  </button>
                )}
                <button
                  onClick={() => window.print()}
                  className="btn-secondary"
                >
                  <Printer className="h-4 w-4" />
                  {lang === "ta" ? "அச்சிடு" : "Print Report"}
                </button>
                <button onClick={handleReset} className="btn-primary shrink-0">
                  <RotateCcw className="h-4 w-4" />
                  {t.scan.resetBtn}
                </button>
              </div>
            </div>

            {/* Key Quantitative Metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-5">
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 p-4">
                <div className="text-xs font-medium text-emerald-800">{t.scan.greenHealth}</div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-950">{result.green_health_score}%</div>
              </div>
              <div className="rounded-xl bg-orange-50/70 border border-orange-100 p-4">
                <div className="text-xs font-medium text-orange-800">{t.scan.affectedArea}</div>
                <div className="mt-1 text-2xl font-extrabold text-orange-950">{result.affected_area_pct}%</div>
              </div>
              <div className="rounded-xl bg-sky-50/70 border border-sky-100 p-4">
                <div className="text-xs font-medium text-sky-800">{t.scan.leafCoverage}</div>
                <div className="mt-1 text-2xl font-extrabold text-sky-950">{result.leaf_coverage_pct}%</div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="text-xs font-medium text-slate-600">
                  {result.confidence !== null ? t.scan.confidence : t.scan.severity}
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {result.confidence !== null ? `${(result.confidence * 100).toFixed(1)}%` : `${result.severity_score}/100`}
                </div>
              </div>
            </div>

            {/* Side-by-Side Visual Explanations */}
            <div className="grid gap-4 md:grid-cols-2 mt-6">
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                <div className="px-3.5 py-2 border-b border-slate-200 bg-white text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Leaf className="h-3.5 w-3.5 text-agri-700" />
                  {t.scan.originalView}
                </div>
                <img src={result.image_url} alt="Original leaf" className="w-full h-72 object-contain" />
              </div>
              {result.heatmap_url && (
                <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <div className="px-3.5 py-2 border-b border-slate-200 bg-white text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                    {t.scan.heatmapView}
                  </div>
                  <img src={result.heatmap_url} alt="Heatmap explanation" className="w-full h-72 object-contain" />
                </div>
              )}
            </div>

            {/* Top Predictions (if Keras model ran) */}
            {result.top_predictions && result.top_predictions.length > 0 && (
              <div className="mt-6 rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-700">{t.scan.topPredictions}</div>
                {result.top_predictions.map((tp, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-800">{tp.class.replace("___", " — ").replace(/_/g, " ")}</span>
                      <span className="font-bold text-agri-800">{(tp.confidence * 100).toFixed(2)}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full bg-agri-600 rounded-full" style={{ width: `${tp.confidence * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Agronomic Details (CNN Disease-Specific OR Dynamic CV-Based Action Plan) */}
            {result.disease_details ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-xl bg-emerald-50/60 border border-emerald-100 p-4 text-sm text-slate-700">
                  {lang === "ta" ? result.disease_details.description_ta : result.disease_details.description}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  {result.disease_details.symptoms.length > 0 && (
                    <div className="rounded-xl border border-slate-100 p-4">
                      <h4 className="font-bold text-sm text-slate-900 mb-2">{t.scan.symptoms}</h4>
                      <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
                        {result.disease_details.symptoms.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {result.disease_details.treatment.length > 0 && (
                    <div className="rounded-xl border border-slate-100 p-4">
                      <h4 className="font-bold text-sm text-slate-900 mb-2 flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-agri-700" />
                        {t.scan.treatment}
                      </h4>
                      <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
                        {result.disease_details.treatment.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {result.disease_details.organic_treatment.length > 0 && (
                    <div className="rounded-xl border border-slate-100 p-4">
                      <h4 className="font-bold text-sm text-slate-900 mb-2">{t.scan.organic}</h4>
                      <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
                        {result.disease_details.organic_treatment.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                  {result.disease_details.prevention.length > 0 && (
                    <div className="rounded-xl border border-slate-100 p-4">
                      <h4 className="font-bold text-sm text-slate-900 mb-2">{t.scan.prevention}</h4>
                      <ul className="space-y-1.5 text-xs text-slate-600 list-disc list-inside">
                        {result.disease_details.prevention.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (() => {
              const advisory = getCvAdvisory(result.severity_level, result.affected_area_pct);
              const causes = lang === "ta" ? advisory.causesTa : advisory.causes;
              const solve = lang === "ta" ? advisory.solveTa : advisory.solve;
              const organic = lang === "ta" ? advisory.organicTa : advisory.organic;
              const prevent = lang === "ta" ? advisory.preventTa : advisory.prevent;
              return (
                <div className="mt-6 space-y-4">
                  {/* Action Plan Header */}
                  <div className="rounded-2xl bg-gradient-to-r from-[#0B2B1C] to-emerald-800 text-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                        <Stethoscope className="h-3.5 w-3.5" />
                        {lang === "ta" ? "விவசாய ஆலோசனை & தீர்வு திட்டம்" : "Agronomic Care & Action Plan"}
                      </div>
                      <p className="text-sm text-emerald-50 leading-relaxed max-w-2xl">
                        {lang === "ta" ? advisory.summaryTa : advisory.summary}
                      </p>
                    </div>
                    <Link
                      to="/knowledge"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 text-[#0B2B1C] px-4 py-2 text-xs font-bold hover:bg-emerald-300 transition shrink-0 print:hidden"
                    >
                      <BookOpen className="h-4 w-4" />
                      {lang === "ta" ? "நோய் நூலகம்" : "Disease Library"}
                    </Link>
                  </div>

                  {/* 4 Detailed Action Cards */}
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
                      <h4 className="font-bold text-sm text-slate-900 mb-2.5 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                        {lang === "ta" ? "சாத்தியமான காரணங்கள்" : "Possible Causes"}
                      </h4>
                      <ul className="space-y-2 text-xs text-slate-700">
                        {causes.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <h4 className="font-bold text-sm text-slate-900 mb-2.5 flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-emerald-700" />
                        {lang === "ta" ? "எப்படி தீர்ப்பது (உடனடி நடவடிக்கை)" : "How to Solve (Immediate Action)"}
                      </h4>
                      <ul className="space-y-2 text-xs text-slate-700">
                        {solve.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white shrink-0">
                              {i + 1}
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-lime-200 bg-lime-50/50 p-4">
                      <h4 className="font-bold text-sm text-slate-900 mb-2.5 flex items-center gap-2">
                        <Sprout className="h-4 w-4 text-lime-700" />
                        {lang === "ta" ? "இயற்கை / குறைந்த செலவு தீர்வுகள்" : "Organic & Low-Impact Remedies"}
                      </h4>
                      <ul className="space-y-2 text-xs text-slate-700">
                        {organic.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-lime-600 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
                      <h4 className="font-bold text-sm text-slate-900 mb-2.5 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-sky-700" />
                        {lang === "ta" ? "எப்படி தடுப்பது (தடுப்பு முறைகள்)" : "How to Prevent (Best Practices)"}
                      </h4>
                      <ul className="space-y-2 text-xs text-slate-700">
                        {prevent.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-sky-600 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Next step tip */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700">
                    <Info className="h-4 w-4 text-agri-700 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-slate-900">
                        {lang === "ta" ? "அடுத்த படி: " : "Recommended Next Step: "}
                      </strong>
                      {lang === "ta" ? advisory.nextStepTa : advisory.nextStep}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* User Feedback */}
            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-medium text-slate-700">{t.scan.feedbackPrompt}</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleFeedback("correct")}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    result.feedback === "correct"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-emerald-50"
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" /> {t.scan.correct}
                </button>
                <button
                  onClick={() => handleFeedback("incorrect")}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    result.feedback === "incorrect"
                      ? "border-red-400 bg-red-50 text-red-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-red-50"
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" /> {t.scan.incorrect}
                </button>
                {feedbackMsg && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {feedbackMsg}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
