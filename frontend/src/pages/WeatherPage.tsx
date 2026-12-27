import { useEffect, useState } from "react";
import { Thermometer, Droplets, CloudRain, Wind, RefreshCw, AlertCircle } from "lucide-react";
import { api, WeatherRiskResponse } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { SeverityBadge } from "../components/SeverityBadge";

const PRESETS = [
  { name: "Coimbatore, Tamil Nadu", latitude: 11.0168, longitude: 76.9558 },
  { name: "Chennai, Tamil Nadu", latitude: 13.0827, longitude: 80.2707 },
  { name: "Madurai, Tamil Nadu", latitude: 9.9252, longitude: 78.1198 },
  { name: "Thanjavur, Tamil Nadu", latitude: 10.787, longitude: 79.1378 },
  { name: "Salem, Tamil Nadu", latitude: 11.6643, longitude: 78.146 },
  { name: "Erode, Tamil Nadu", latitude: 11.341, longitude: 77.7172 },
  { name: "Tiruchirappalli, Tamil Nadu", latitude: 10.7905, longitude: 78.7047 },
  { name: "Ooty (Nilgiris), Tamil Nadu", latitude: 11.4102, longitude: 76.695 },
];

export function WeatherPage() {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [selectedName, setSelectedName] = useState(user?.location || PRESETS[0].name);
  const [data, setData] = useState<WeatherRiskResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = async (presetName: string) => {
    const preset = PRESETS.find((p) => p.name === presetName) || PRESETS[0];
    setLoading(true);
    setError(null);
    try {
      const res = await api.getWeatherRisk(preset.latitude, preset.longitude, preset.name);
      setData(res);
    } catch (err: any) {
      setError(err.message || "Failed to fetch live weather.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWeather(selectedName);
  }, [selectedName]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t.weather.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.weather.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <select
            className="input-field sm:w-64"
            value={selectedName}
            onChange={(e) => setSelectedName(e.target.value)}
          >
            {PRESETS.map((p) => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
          <button onClick={() => loadWeather(selectedName)} className="btn-secondary p-2.5" title={t.common.refresh}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs text-slate-500"><Thermometer className="h-4 w-4 text-orange-500" /> {t.weather.temp}</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{data.current.temperature_c}°C</div>
              <div className="text-[11px] text-slate-400">{data.current.condition}</div>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs text-slate-500"><Droplets className="h-4 w-4 text-sky-500" /> {t.weather.humidity}</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{data.current.humidity_pct}%</div>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs text-slate-500"><CloudRain className="h-4 w-4 text-blue-500" /> {t.weather.precip}</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{data.current.precipitation_mm} mm</div>
            </div>
            <div className="glass-panel rounded-2xl p-4">
              <div className="flex items-center gap-2 text-xs text-slate-500"><Wind className="h-4 w-4 text-teal-500" /> {t.weather.wind}</div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{data.current.wind_speed_kmh} km/h</div>
            </div>
            <div className="rounded-2xl bg-[#0B2B1C] p-4 text-white shadow-soft">
              <div className="text-xs text-emerald-200">{t.weather.overallRisk}</div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-extrabold">{data.overall_risk_score}</span>
                <span className="text-xs text-emerald-300">/100</span>
              </div>
              <div className="mt-1"><SeverityBadge level={data.overall_risk_level} /></div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.disease_risks.map((risk) => (
              <div key={risk.id} className="glass-panel rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">{lang === "ta" ? risk.name_ta : risk.name}</h3>
                    <div className="text-[11px] text-slate-400 mt-0.5">{risk.crops.join(", ")}</div>
                  </div>
                  <SeverityBadge level={risk.level} />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-500">Risk Index</span>
                    <span>{risk.score}/100</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        risk.score >= 75 ? "bg-red-500" : risk.score >= 45 ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${risk.score}%` }}
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {lang === "ta" ? risk.advisory_ta : risk.advisory}
                </p>
              </div>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-6 overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">{t.weather.forecastTitle}</h2>
              <span className="text-[11px] font-medium text-slate-400">{t.weather.source}</span>
            </div>
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2.5 font-semibold">Date</th>
                  <th className="pb-2.5 font-semibold">Condition</th>
                  <th className="pb-2.5 font-semibold">Min / Max</th>
                  <th className="pb-2.5 font-semibold">Humidity</th>
                  <th className="pb-2.5 font-semibold">Rain</th>
                  <th className="pb-2.5 font-semibold">Peak Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.forecast.map((d) => (
                  <tr key={d.date}>
                    <td className="py-3 font-semibold text-slate-800">{d.date}</td>
                    <td className="py-3 text-slate-600">{d.condition}</td>
                    <td className="py-3 text-slate-700">{d.temp_min}° / {d.temp_max}°C</td>
                    <td className="py-3 text-slate-700">{d.humidity_mean}%</td>
                    <td className="py-3 text-slate-700">{d.precipitation_mm} mm</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-800">{lang === "ta" ? d.peak_risk_name_ta : d.peak_risk_name}</span>
                        <SeverityBadge level={d.peak_risk_level} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
