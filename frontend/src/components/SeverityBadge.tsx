export function SeverityBadge({ level }: { level: string }) {
  const normalized = (level || "Unknown").toLowerCase();
  let styles = "bg-slate-100 text-slate-700 border-slate-200";
  if (normalized === "none" || normalized === "healthy") {
    styles = "bg-emerald-50 text-emerald-700 border-emerald-200";
  } else if (normalized === "low") {
    styles = "bg-lime-50 text-lime-700 border-lime-200";
  } else if (normalized === "moderate" || normalized === "medium") {
    styles = "bg-amber-50 text-amber-700 border-amber-200";
  } else if (normalized === "high") {
    styles = "bg-orange-50 text-orange-700 border-orange-200";
  } else if (normalized === "critical") {
    styles = "bg-red-50 text-red-700 border-red-200";
  }

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles}`}>
      {level}
    </span>
  );
}
