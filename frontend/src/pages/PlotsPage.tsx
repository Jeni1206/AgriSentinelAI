import { useEffect, useState, FormEvent } from "react";
import { Plus, MapPin, Trash2 } from "lucide-react";
import { api, FarmPlot } from "../lib/api";
import { useLanguage } from "../context/LanguageContext";
import { SeverityBadge } from "../components/SeverityBadge";

export function PlotsPage() {
  const { t } = useLanguage();
  const [plots, setPlots] = useState<FarmPlot[]>([]);
  const [name, setName] = useState("");
  const [cropType, setCropType] = useState("Tomato");
  const [area, setArea] = useState("1.5");
  const [soilType, setSoilType] = useState("Red Loam");
  const [notes, setNotes] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = () => api.listPlots().then((r) => setPlots(r.plots)).catch(() => {});

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    await api.createPlot({
      name,
      crop_type: cropType,
      area_acres: parseFloat(area) || 1.0,
      soil_type: soilType,
      notes,
    });
    setName("");
    setNotes("");
    setShowForm(false);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this farm plot?")) return;
    await api.deletePlot(id);
    setPlots((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t.plots.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.plots.subtitle}</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          {t.plots.addPlot}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="glass-panel rounded-2xl p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">{t.plots.plotName}</label>
            <input className="input-field" required value={name} onChange={(e) => setName(e.target.value)} placeholder="North Block A" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">{t.plots.cropType}</label>
            <input className="input-field" required value={cropType} onChange={(e) => setCropType(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">{t.plots.area}</label>
            <input className="input-field" type="number" step="0.1" min="0.1" required value={area} onChange={(e) => setArea(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">{t.plots.soil}</label>
            <input className="input-field" value={soilType} onChange={(e) => setSoilType(e.target.value)} />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <input className="input-field" placeholder="Notes (irrigation type, sowing date...)" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary flex-1">{t.common.save}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">{t.common.cancel}</button>
          </div>
        </form>
      )}

      {plots.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-500">
          <MapPin className="mx-auto h-8 w-8 text-slate-300 mb-2" />
          {t.plots.empty}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plots.map((plot) => (
            <div key={plot.id} className="glass-panel rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">{plot.name}</h3>
                  <div className="text-xs font-semibold text-agri-700 mt-0.5">{plot.crop_type}</div>
                </div>
                <button
                  onClick={() => handleDelete(plot.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1">{plot.area_acres} acres</span>
                <span className="rounded-lg bg-slate-100 px-2.5 py-1">{plot.soil_type}</span>
                <span className="rounded-lg bg-emerald-50 text-agri-800 font-semibold px-2.5 py-1">
                  {plot.scan_count} {t.plots.scansCount}
                </span>
              </div>
              {plot.latest_severity && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>Latest:</span> <SeverityBadge level={plot.latest_severity} />
                </div>
              )}
              {plot.notes && <p className="text-xs text-slate-500">{plot.notes}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
