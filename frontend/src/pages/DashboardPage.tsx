import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ScanLine,
  Activity,
  Leaf,
  MapPin,
  CloudRain,
  ArrowRight,
  AlertTriangle,
  Droplets,
  Thermometer,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { api, AnalyticsSummary, ModelStatus, ScanRecord, WeatherRiskResponse } from "../lib/api";
import { SeverityBadge } from "../components/SeverityBadge";

export function DashboardPage() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [recentScans, setRecentScans] = useState<ScanRecord[]>([]);
  const [weather, setWeather] = useState<WeatherRiskResponse | null>(null);
  const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getAnalytics().catch(() => null),
      api.listScans().catch(() => ({ scans: [], total: 0 })),
      api.getWeatherRisk(user?.latitude || 11.0168, user?.longitude || 76.9558, user?.location || "Coimbatore, Tamil Nadu").catch(() => null),
      api.getModelStatus().catch(() => null),
    ]).then(([a, s, w, m]) => {
      setAnalytics(a);
      setRecentScans(s.scans.slice(0, 5));
      setWeather(w);
      setModelStatus(m);
      setLoading(false);
    });
  }, [user?.latitude, user?.longitude, user?.location]);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B2B1C] via-[#11422B] to-[#175B3A] p-6 sm:p-8 text-white shadow-soft">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-emerald-200">
              <Leaf className="h-3.5 w-3.5" />
              <span>{user?.farm_name || user?.location}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t.dashboard.greeting}, {user?.name?.split(" ")[0]}
            </h1>
            <p className="text-sm text-emerald-100/80">{t.dashboard.subtitle}</p>
          </div>
          <Link to="/scan" className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-agri-950 shadow-lg transition hover:bg-emerald-300 shrink-0">
            <ScanLine className="h-4.5 w-4.5" />
            {t.dashboard.quickScan}
          </Link>
        </div>
      </div>

      {/* Honest Model Status Notice */}
      {modelStatus && !modelStatus.ready && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-amber-950">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div className="space-y-1 text-sm">
            <div className="font-bold">{t.dashboard.modelBannerTitle}</div>
            <p className="text-amber-900/85 text-xs leading-relaxed">{t.dashboard.modelBannerDesc}</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t.dashboard.totalScans}</span>
            <div className="rounded-xl bg-emerald-50 p-2 text-agri-700">
              <ScanLine className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900">
            {loading ? "—" : analytics?.total_scans ?? 0}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t.dashboard.avgHealth}</span>
            <div className="rounded-xl bg-lime-50 p-2 text-lime-700">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900">
            {loading ? "—" : `${analytics?.avg_green_health_score ?? 0}%`}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t.dashboard.activePlots}</span>
            <div className="rounded-xl bg-sky-50 p-2 text-sky-700">
              <MapPin className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900">
            {loading ? "—" : analytics?.plots_count ?? 0}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t.dashboard.weatherRisk}</span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
              <CloudRain className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900">
              {weather ? `${weather.overall_risk_score}` : "—"}
            </span>
            <span className="text-xs font-semibold text-slate-400">/100</span>
            {weather && <SeverityBadge level={weather.overall_risk_level} />}
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Scans + Weather Summary */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">{t.dashboard.recentScans}</h2>
            <Link to="/history" className="inline-flex items-center gap-1 text-xs font-semibold text-agri-700 hover:underline">
              {t.common.viewAll} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentScans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-10 text-center">
              <Leaf className="mx-auto h-8 w-8 text-slate-300 mb-2" />
              <p className="text-sm text-slate-500 mb-4">{t.dashboard.noScansYet}</p>
              <Link to="/scan" className="btn-primary">
                <ScanLine className="h-4 w-4" />
                {t.dashboard.quickScan}
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentScans.map((scan) => (
                <div key={scan.id} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-3 hover:bg-emerald-50/40 transition">
                  <img
                    src={scan.image_url}
                    alt="Leaf scan"
                    className="h-14 w-14 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-semibold text-sm text-slate-900 truncate">
                        {scan.disease_details
                          ? lang === "ta"
                            ? scan.disease_details.name_ta
                            : scan.disease_details.name
                          : `${scan.crop_name || "Leaf"} — ${lang === "ta" ? "திசு பகுப்பாய்வு" : "CV Tissue Scan"}`}
                      </div>
                      <SeverityBadge level={scan.severity_level} />
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-500">
                      <span>{new Date(scan.created_at).toLocaleString()}</span>
                      <span>• {t.scan.greenHealth}: {scan.green_health_score}%</span>
                      <span>• {t.scan.affectedArea}: {scan.affected_area_pct}%</span>
                      {scan.plot_name && <span>• {scan.plot_name}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">{t.nav.weather}</h2>
            <Link to="/weather" className="text-xs font-semibold text-agri-700 hover:underline">
              {t.common.viewAll}
            </Link>
          </div>

          {weather ? (
            <div className="space-y-4 flex-1">
              <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-sky-50 border border-emerald-100 p-4">
                <div className="text-xs font-medium text-slate-500">{weather.location}</div>
                <div className="mt-1 flex items-center justify-between">
                  <div className="text-3xl font-extrabold text-slate-900">{weather.current.temperature_c}°C</div>
                  <div className="text-xs font-semibold text-agri-800">{weather.current.condition}</div>
                </div>
                <div className="mt-3 flex gap-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1"><Droplets className="h-3.5 w-3.5 text-sky-600" /> {weather.current.humidity_pct}%</span>
                  <span className="inline-flex items-center gap-1"><Thermometer className="h-3.5 w-3.5 text-amber-600" /> {weather.current.precipitation_mm} mm</span>
                </div>
              </div>

              <div className="space-y-2.5">
                {weather.disease_risks.slice(0, 3).map((risk) => (
                  <div key={risk.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{lang === "ta" ? risk.name_ta : risk.name}</span>
                      <span className="font-bold text-slate-900">{risk.score}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          risk.score >= 75 ? "bg-red-500" : risk.score >= 45 ? "bg-amber-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${risk.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">{t.common.loading}</p>
          )}
        </div>
      </div>
    </div>
  );
}
