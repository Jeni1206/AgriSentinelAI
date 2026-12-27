import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { api, AnalyticsSummary } from "../lib/api";
import { useLanguage } from "../context/LanguageContext";

const SEVERITY_COLORS: Record<string, string> = {
  None: "#10b981",
  Low: "#84cc16",
  Moderate: "#f59e0b",
  High: "#f97316",
  Critical: "#ef4444",
  Uncertain: "#94a3b8",
  Unknown: "#94a3b8",
};

export function AnalyticsPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAnalytics().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">{t.common.loading}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t.analytics.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{t.analytics.subtitle}</p>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-500">{t.analytics.modelScans}</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{data?.model_classified_scans ?? 0}</div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-500">{t.analytics.cvScans}</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">{data?.cv_only_scans ?? 0}</div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-500">{t.analytics.avgConfidence}</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {data?.avg_confidence_pct !== null && data?.avg_confidence_pct !== undefined
              ? `${data.avg_confidence_pct}%`
              : "N/A"}
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <div className="text-xs font-semibold text-slate-500">{t.analytics.feedbackAccuracy}</div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {data?.feedback_accuracy_pct !== null && data?.feedback_accuracy_pct !== undefined
              ? `${data.feedback_accuracy_pct}%`
              : "N/A"}
          </div>
        </div>
      </div>

      {data && data.total_scans === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-sm text-slate-500">
          {t.common.noData}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Trend Chart */}
          <div className="glass-panel rounded-2xl p-6 lg:col-span-2">
            <h2 className="text-sm font-bold text-slate-900 mb-4">{t.analytics.trendTitle}</h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.timeline || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="avg_health_score" name="Health %" stroke="#148349" fill="#bbf7d0" fillOpacity={0.6} />
                  <Area type="monotone" dataKey="avg_affected_pct" name="Affected %" stroke="#f97316" fill="#fed7aa" fillOpacity={0.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Severity Pie */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-sm font-bold text-slate-900 mb-4">{t.analytics.severityTitle}</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data?.severity_distribution || []}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {(data?.severity_distribution || []).map((entry, idx) => (
                      <Cell key={idx} fill={SEVERITY_COLORS[entry.name] || "#64748b"} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Crop Bar */}
          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-sm font-bold text-slate-900 mb-4">{t.analytics.cropsTitle}</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.crop_distribution || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="crop" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#148349" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
