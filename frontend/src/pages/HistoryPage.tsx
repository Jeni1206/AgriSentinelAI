import { useEffect, useState } from "react";
import { Search, Download, Trash2, ThumbsUp, ThumbsDown, Clock } from "lucide-react";
import { api, ScanRecord } from "../lib/api";
import { useLanguage } from "../context/LanguageContext";
import { SeverityBadge } from "../components/SeverityBadge";

export function HistoryPage() {
  const { lang, t } = useLanguage();
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("All");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.listScans({ search, severity });
      setScans(res.scans);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [severity]);

  const handleDelete = async (id: number) => {
    if (!window.confirm(t.history.confirmDelete)) return;
    await api.deleteScan(id);
    setScans((prev) => prev.filter((s) => s.id !== id));
  };

  const handleFeedback = async (id: number, feedback: "correct" | "incorrect") => {
    const updated = await api.submitFeedback(id, feedback);
    setScans((prev) => prev.map((s) => (s.id === id ? updated : s)));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t.history.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.history.subtitle}</p>
        </div>
        <button onClick={() => api.exportScansCsv()} className="btn-secondary shrink-0">
          <Download className="h-4 w-4" />
          {t.common.exportCsv}
        </button>
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            className="input-field pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder={t.history.searchPlaceholder}
          />
        </div>
        <select
          className="input-field sm:w-44"
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
        >
          <option value="All">{t.history.severityFilter}: {t.common.all}</option>
          <option value="None">None</option>
          <option value="Low">Low</option>
          <option value="Moderate">Moderate</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>
        <button onClick={load} className="btn-primary">{t.common.search}</button>
      </div>

      {/* Records List */}
      {loading ? (
        <div className="text-center py-12 text-sm text-slate-500">{t.common.loading}</div>
      ) : scans.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-500">
          <Clock className="mx-auto h-8 w-8 text-slate-300 mb-2" />
          {t.history.empty}
        </div>
      ) : (
        <div className="space-y-3">
          {scans.map((scan) => (
            <div key={scan.id} className="glass-panel rounded-2xl p-4 flex flex-col gap-4 md:flex-row md:items-center">
              <div className="flex gap-2 shrink-0">
                <img src={scan.image_url} alt="Original" className="h-20 w-20 rounded-xl object-cover border border-slate-200" />
                {scan.heatmap_url && (
                  <img src={scan.heatmap_url} alt="Heatmap" className="h-20 w-20 rounded-xl object-cover border border-slate-200" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-slate-900 truncate">
                    {scan.disease_details
                      ? lang === "ta"
                        ? scan.disease_details.name_ta
                        : scan.disease_details.name
                      : `${scan.crop_name || "Leaf"} — ${lang === "ta" ? "CV திசு பகுப்பாய்வு" : "CV Tissue Analysis"}`}
                  </h3>
                  <SeverityBadge level={scan.severity_level} />
                  {scan.confidence !== null && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-agri-800">
                      {(scan.confidence * 100).toFixed(1)}%
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span>{new Date(scan.created_at).toLocaleString()}</span>
                  <span>{t.scan.greenHealth}: <strong className="text-slate-700">{scan.green_health_score}%</strong></span>
                  <span>{t.scan.affectedArea}: <strong className="text-slate-700">{scan.affected_area_pct}%</strong></span>
                  {scan.plot_name && <span>Plot: <strong className="text-slate-700">{scan.plot_name}</strong></span>}
                </div>
                {scan.notes && <p className="text-xs text-slate-600 italic">“{scan.notes}”</p>}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleFeedback(scan.id, "correct")}
                  className={`rounded-lg border p-2 transition ${
                    scan.feedback === "correct"
                      ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 text-slate-500 hover:bg-emerald-50"
                  }`}
                  title={t.scan.correct}
                >
                  <ThumbsUp className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleFeedback(scan.id, "incorrect")}
                  className={`rounded-lg border p-2 transition ${
                    scan.feedback === "incorrect"
                      ? "border-red-400 bg-red-50 text-red-700"
                      : "border-slate-200 text-slate-500 hover:bg-red-50"
                  }`}
                  title={t.scan.incorrect}
                >
                  <ThumbsDown className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(scan.id)}
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600 transition"
                  title={t.common.delete}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
