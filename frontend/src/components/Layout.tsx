import { useState, useEffect, ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ScanLine,
  History,
  BarChart3,
  CloudRain,
  MapPin,
  BookOpen,
  LogOut,
  Languages,
  Sprout,
  Menu,
  X,
  Cpu,
  Download,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { api, ModelStatus } from "../lib/api";
import { VoiceAssistant } from "./VoiceAssistant";

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modelStatus, setModelStatus] = useState<ModelStatus | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const location = useLocation();
  const apkUrl = import.meta.env.VITE_APK_DOWNLOAD_URL || "/downloads/AgriSentinel.apk";

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    api.getModelStatus().then(setModelStatus).catch(() => {});
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }
    const link = document.createElement("a");
    link.href = apkUrl;
    link.download = "AgriSentinel.apk";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const navItems = [
    { to: "/", label: t.nav.dashboard, icon: LayoutDashboard },
    { to: "/scan", label: t.nav.scan, icon: ScanLine },
    { to: "/history", label: t.nav.history, icon: History },
    { to: "/analytics", label: t.nav.analytics, icon: BarChart3 },
    { to: "/weather", label: t.nav.weather, icon: CloudRain },
    { to: "/plots", label: t.nav.plots, icon: MapPin },
    { to: "/knowledge", label: t.nav.knowledge, icon: BookOpen },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#0B2B1C] text-emerald-50">
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-agri-600 text-agri-950 shadow-lg">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">{t.brand}</div>
            <div className="text-[11px] text-emerald-300/80 leading-tight">Precision Crop Intel</div>
          </div>
        </div>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-emerald-200 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-emerald-500/20 text-white shadow-inner ring-1 ring-emerald-400/30"
                    : "text-emerald-100/75 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-2.5">
        <div className="rounded-xl bg-white/5 p-3">
          <div className="text-xs font-semibold text-white truncate">{user?.name}</div>
          <div className="text-[11px] text-emerald-300/80 truncate">{user?.farm_name || user?.location}</div>
        </div>
        <button
          onClick={handleInstallClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/30 hover:text-white"
        >
          <Download className="h-3.5 w-3.5" />
          {installPrompt
            ? lang === "ta"
              ? "செயலியை நிறுவு"
              : "Install App"
            : lang === "ta"
            ? "Android APK பதிவிறக்கம்"
            : "Download APK"}
        </button>
        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-red-500/20 hover:border-red-400/30 hover:text-red-100"
        >
          <LogOut className="h-3.5 w-3.5" />
          {t.common.logout}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7F4]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">{SidebarContent}</aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 max-w-[85vw]">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-emerald-950/5 bg-white/80 px-4 py-3 backdrop-blur-md lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="truncate">{t.tagline}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <VoiceAssistant />

            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                modelStatus?.ready
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
              title={modelStatus?.message || ""}
            >
              <Cpu className="h-3.5 w-3.5" />
              <span>{modelStatus?.ready ? t.common.modelReady : t.common.cvMode}</span>
            </div>

            <button
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-emerald-50 hover:border-emerald-200 hover:text-agri-800"
            >
              <Languages className="h-3.5 w-3.5 text-agri-700" />
              <span>{lang === "en" ? "தமிழ்" : "English"}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
