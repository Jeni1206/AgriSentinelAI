const TOKEN_KEY = "agrisentinel_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  farm_name: string;
  location: string;
  latitude: number;
  longitude: number;
  preferred_language: "en" | "ta";
  created_at: string;
}

export interface ModelStatus {
  ready: boolean;
  model_file_found: boolean;
  model_path: string;
  model_file_size_mb: number;
  tensorflow_installed: boolean;
  tensorflow_version: string | null;
  num_classes: number;
  input_shape: number[];
  pixel_range: string;
  download_url: string;
  message: string;
}

export interface DiseaseDetail {
  class_name: string;
  name: string;
  name_ta: string;
  crop: string;
  crop_ta: string;
  pathogen_type: string;
  severity: string;
  weather_risk_group: string;
  is_healthy: boolean;
  description: string;
  description_ta: string;
  symptoms: string[];
  causes: string[];
  treatment: string[];
  organic_treatment: string[];
  prevention: string[];
}

export interface ScanRecord {
  id: number;
  plot_id: number | null;
  plot_name: string | null;
  image_url: string;
  heatmap_url: string | null;
  prediction_mode: string;
  model_used: boolean;
  predicted_class: string | null;
  crop_name: string | null;
  is_healthy: boolean | null;
  confidence: number | null;
  top_predictions: Array<{ class: string; confidence: number }> | null;
  leaf_coverage_pct: number;
  affected_area_pct: number;
  green_health_score: number;
  severity_level: string;
  severity_score: number;
  explanation_method: string;
  image_quality_note: string;
  notes: string;
  feedback: "correct" | "incorrect" | null;
  created_at: string;
  disease_details: DiseaseDetail | null;
  model_status?: ModelStatus;
}

export interface FarmPlot {
  id: number;
  name: string;
  crop_type: string;
  area_acres: number;
  soil_type: string;
  notes: string;
  created_at: string;
  scan_count: number;
  latest_severity: string | null;
}

export interface AnalyticsSummary {
  total_scans: number;
  plots_count: number;
  model_classified_scans: number;
  cv_only_scans: number;
  healthy_scans: number;
  avg_confidence_pct: number | null;
  avg_green_health_score: number;
  avg_affected_area_pct: number;
  feedback_correct: number;
  feedback_incorrect: number;
  feedback_accuracy_pct: number | null;
  severity_distribution: Array<{ name: string; value: number }>;
  disease_distribution: Array<{ class_name: string; name: string; count: number }>;
  crop_distribution: Array<{ crop: string; count: number }>;
  timeline: Array<{ date: string; scans: number; avg_health_score: number; avg_affected_pct: number }>;
}

export interface VoiceInterpretResponse {
  action: string;
  route: string | null;
  query: string | null;
  language_switch: "en" | "ta" | null;
  location_match: string | null;
  disease_match: DiseaseDetail | null;
  spoken_reply: string;
  spoken_reply_ta: string;
}

export interface WeatherPreset {
  name: string;
  latitude: number;
  longitude: number;
}

export interface WeatherRiskResponse {
  source: string;
  location: string;
  latitude: number;
  longitude: number;
  timezone: string;
  current: {
    temperature_c: number;
    apparent_temperature_c: number;
    humidity_pct: number;
    precipitation_mm: number;
    wind_speed_kmh: number;
    condition: string;
    weather_code: number;
    time: string;
  };
  overall_risk_score: number;
  overall_risk_level: string;
  disease_risks: Array<{
    id: string;
    name: string;
    name_ta: string;
    score: number;
    level: string;
    crops: string[];
    advisory: string;
    advisory_ta: string;
  }>;
  forecast: Array<{
    date: string;
    temp_max: number;
    temp_min: number;
    humidity_mean: number;
    precipitation_mm: number;
    condition: string;
    peak_risk_name: string;
    peak_risk_name_ta: string;
    peak_risk_score: number;
    peak_risk_level: string;
  }>;
  presets: WeatherPreset[];
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      detail = errData.detail || errData.error || detail;
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  getModelStatus: () => request<ModelStatus>("/api/predictions/model/status"),
  register: (payload: {
    name: string;
    email: string;
    password: string;
    farm_name: string;
    location: string;
    preferred_language: "en" | "ta";
  }) =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (email: string, password: string) =>
    request<{ access_token: string; user: UserProfile }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<UserProfile>("/api/auth/me"),
  updateProfile: (payload: Partial<UserProfile>) =>
    request<UserProfile>("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  analyzeLeaf: (formData: FormData) =>
    request<ScanRecord>("/api/predictions/analyze", {
      method: "POST",
      body: formData,
    }),

  listScans: (params?: { search?: string; severity?: string; plot_id?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.severity && params.severity !== "All") qs.set("severity", params.severity);
    if (params?.plot_id) qs.set("plot_id", params.plot_id);
    const q = qs.toString();
    return request<{ scans: ScanRecord[]; total: number }>(`/api/scans${q ? `?${q}` : ""}`);
  },
  submitFeedback: (scanId: number, feedback: "correct" | "incorrect") =>
    request<ScanRecord>(`/api/scans/${scanId}/feedback`, {
      method: "PATCH",
      body: JSON.stringify({ feedback }),
    }),
  deleteScan: (scanId: number) =>
    request<{ deleted: boolean }>(`/api/scans/${scanId}`, { method: "DELETE" }),
  exportScansCsv: async () => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/scans/export/csv`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("Failed to export CSV");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "agrisentinel_scan_history.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  getAnalytics: () => request<AnalyticsSummary>("/api/analytics/summary"),

  listPlots: () => request<{ plots: FarmPlot[] }>("/api/plots"),
  createPlot: (payload: { name: string; crop_type: string; area_acres: number; soil_type: string; notes: string }) =>
    request<FarmPlot>("/api/plots", { method: "POST", body: JSON.stringify(payload) }),
  deletePlot: (plotId: number) =>
    request<{ deleted: boolean }>(`/api/plots/${plotId}`, { method: "DELETE" }),

  getWeatherRisk: (lat: number, lon: number, location: string) =>
    request<WeatherRiskResponse>(
      `/api/weather/risk?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&location=${encodeURIComponent(location)}`
    ),

  getKnowledge: (params?: { search?: string; crop?: string; pathogen?: string }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set("search", params.search);
    if (params?.crop && params.crop !== "All") qs.set("crop", params.crop);
    if (params?.pathogen && params.pathogen !== "All") qs.set("pathogen", params.pathogen);
    const q = qs.toString();
    return request<{ items: DiseaseDetail[]; total: number; crops: string[] }>(`/api/knowledge${q ? `?${q}` : ""}`);
  },

  interpretVoice: (transcript: string, language: "en" | "ta") =>
    request<VoiceInterpretResponse>("/api/voice/interpret", {
      method: "POST",
      body: JSON.stringify({ transcript, language }),
    }),
};
