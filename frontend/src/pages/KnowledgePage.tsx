import { useEffect, useState } from "react";
import { Search, X, Download } from "lucide-react";
import { api, DiseaseDetail } from "../lib/api";
import { useLanguage } from "../context/LanguageContext";
import { SeverityBadge } from "../components/SeverityBadge";

export function KnowledgePage() {
  const { lang, t } = useLanguage();
  const [items, setItems] = useState<DiseaseDetail[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [crop, setCrop] = useState("All");
  const [pathogen, setPathogen] = useState("All");
  const [active, setActive] = useState<DiseaseDetail | null>(null);

  useEffect(() => {
    api.getKnowledge({ search, crop, pathogen }).then((res) => {
      setItems(res.items);
      setCrops(res.crops);
    });
  }, [search, crop, pathogen]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t.knowledge.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.knowledge.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a href="/api/knowledge/export/csv" download="plant_disease_library.csv" className="btn-secondary">
            <Download className="h-4 w-4" />
            CSV Dataset
          </a>
          <a href="/api/knowledge/export/json" download="plant_disease_library.json" className="btn-primary">
            <Download className="h-4 w-4" />
            JSON Dataset
          </a>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.knowledge.searchPlaceholder}
          />
        </div>
        <select className="input-field sm:w-44" value={crop} onChange={(e) => setCrop(e.target.value)}>
          <option value="All">{t.knowledge.allCrops}</option>
          {crops.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className="input-field sm:w-44" value={pathogen} onChange={(e) => setPathogen(e.target.value)}>
          <option value="All">{t.knowledge.allPathogens}</option>
          <option value="Fungal">Fungal</option>
          <option value="Bacterial">Bacterial</option>
          <option value="Viral">Viral</option>
          <option value="Oomycete">Oomycete</option>
          <option value="Pest">Pest</option>
          <option value="None">Healthy</option>
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <button
            key={item.class_name}
            onClick={() => setActive(item)}
            className="glass-panel rounded-2xl p-5 text-left transition hover:-translate-y-0.5 hover:border-agri-300 space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-agri-700">
                {lang === "ta" ? item.crop_ta : item.crop}
              </div>
              <SeverityBadge level={item.severity} />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">
              {lang === "ta" ? item.name_ta : item.name}
            </h3>
            <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
              {lang === "ta" ? item.description_ta : item.description}
            </p>
          </button>
        ))}
      </div>

      {/* Detail Modal */}
      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onClick={() => setActive(null)}>
          <div className="glass-panel max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8 space-y-5 bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-bold text-agri-700 uppercase">{lang === "ta" ? active.crop_ta : active.crop} • {active.pathogen_type}</div>
                <h2 className="text-xl font-extrabold text-slate-900 mt-1">{lang === "ta" ? active.name_ta : active.name}</h2>
                {lang === "ta" && <div className="text-xs text-slate-400">{active.name}</div>}
              </div>
              <button onClick={() => setActive(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{lang === "ta" ? active.description_ta : active.description}</p>

            {[
              { title: t.scan.symptoms, list: active.symptoms },
              { title: t.scan.causes, list: active.causes },
              { title: t.scan.treatment, list: active.treatment },
              { title: t.scan.organic, list: active.organic_treatment },
              { title: t.scan.prevention, list: active.prevention },
            ].map(
              (sec) =>
                sec.list.length > 0 && (
                  <div key={sec.title}>
                    <h4 className="font-bold text-sm text-slate-900 mb-1.5">{sec.title}</h4>
                    <ul className="list-disc list-inside space-y-1 text-xs text-slate-600">
                      {sec.list.map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  </div>
                )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
