import type {
  ChangeStatus,
  ImpactStatus,
  Priority,
  Readiness,
  TaskStatus,
} from "./types";

export type Tone = "neutral" | "good" | "warn" | "critical" | "info" | "accent";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

let counter = 0;
export function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${counter}`;
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const dateYearFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const timeFmt = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDate(iso: string): string {
  const d = new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return (sameYear ? dateFmt : dateYearFmt).format(d);
}

export function formatDateFull(iso: string): string {
  return `${dateYearFmt.format(new Date(iso))} · ${timeFmt.format(new Date(iso))}`;
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.round(days / 30)}mo ago`;
}

export function dayDiff(dateOnly: string): number {
  const target = new Date(dateOnly + (dateOnly.length === 10 ? "T12:00:00" : ""));
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function dueLabel(dateOnly: string): string {
  const diff = dayDiff(dateOnly);
  if (diff === 0) return "Due today";
  if (diff === -1) return "1 day overdue";
  if (diff < -1) return `${Math.abs(diff)} days overdue`;
  if (diff === 1) return "Due tomorrow";
  if (diff <= 6) return `Due in ${diff} days`;
  return `Due ${formatDate(dateOnly)}`;
}

export function isDueOverdue(dateOnly: string): boolean {
  return dayDiff(dateOnly) < 0;
}

export function inputDate(iso: string): string {
  return iso.slice(0, 10);
}

export function todayInput(): string {
  return new Date().toISOString().slice(0, 10);
}

export function inDaysInput(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

export function plural(
  n: number,
  singular: string,
  pluralWord = `${singular}s`,
): string {
  return `${n} ${n === 1 ? singular : pluralWord}`;
}

export function statusTone(status: ChangeStatus): Tone {
  switch (status) {
    case "draft":
    case "submitted":
      return "neutral";
    case "impact_assessment":
    case "impact_validation":
      return "info";
    case "awaiting_implementation":
      return "accent";
    case "under_readiness":
    case "awaiting_release":
      return "warn";
    case "released":
    case "implementing":
    case "implemented":
      return "good";
    case "closed":
      return "neutral";
    case "rejected":
    case "cancelled":
      return "critical";
  }
}

export function impactTone(status: ImpactStatus): Tone {
  switch (status) {
    case "confirmed":
      return "good";
    case "rejected":
      return "neutral";
    case "under_review":
      return "warn";
    case "needs_info":
      return "critical";
    case "proposed":
      return "info";
  }
}

export function taskTone(status: TaskStatus): Tone {
  switch (status) {
    case "approved":
      return "good";
    case "submitted":
      return "info";
    case "blocked":
    case "changes_requested":
      return "critical";
    case "in_progress":
      return "accent";
    case "not_started":
      return "neutral";
    case "cancelled":
      return "neutral";
  }
}

export function priorityTone(priority: Priority): Tone {
  switch (priority) {
    case "critical":
      return "critical";
    case "high":
      return "warn";
    case "medium":
      return "neutral";
    case "low":
      return "neutral";
  }
}

export function readinessTone(state: Readiness["state"]): Tone {
  if (state === "ready") return "good";
  if (state === "at_risk") return "warn";
  return "critical";
}

export function siteLabel(
  sites: Array<{ id: string; code: string; name: string }> | undefined,
  ids: string[],
): string {
  if (!sites) return ids.join(", ");
  return ids
    .map((id) => sites.find((s) => s.id === id)?.code ?? id)
    .join(" · ");
}
