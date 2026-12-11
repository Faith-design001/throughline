import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  BadgeCheck,
  CircleCheck,
  CircleSlash,
  FilePlus2,
  FileText,
  Factory,
  ListPlus,
  Paperclip,
  PencilLine,
  RotateCcw,
  ScanSearch,
  Send,
  ShieldAlert,
  Sparkles,
  Stamp,
  Undo2,
  Upload,
  UserPlus,
  XCircle,
  AlertTriangle,
  Check,
  Minus,
  Rocket,
} from "lucide-react";
import type {
  Change,
  ChangeEvent,
  ChangeEventType,
  ChangeStatus,
  Department,
  Impact,
  ImpactStatus,
  ImplementationTask,
  Priority,
  Readiness,
  TaskStatus,
  User,
} from "../lib/types";
import {
  CATEGORY_LABEL,
  CHANGE_STAGES,
  IMPACT_LABEL,
  PRIORITY_LABEL,
  STATUS_LABEL,
  TASK_LABEL,
  stageIndex,
} from "../lib/types";
import {
  cn,
  dueLabel,
  formatDate,
  impactTone,
  isDueOverdue,
  plural,
  priorityTone,
  readinessTone,
  statusTone,
  taskTone,
  timeAgo,
  type Tone,
} from "../lib/utils";
import { canCompleteTask, canReviewTask, useDemo } from "../lib/store";
import { Avatar, Chip, Panel } from "./ui";

export function ChangeStatusChip({ status }: { status: ChangeStatus }) {
  return (
    <Chip tone={statusTone(status)} dot>
      {STATUS_LABEL[status]}
    </Chip>
  );
}

export function ImpactStatusChip({ status }: { status: ImpactStatus }) {
  return (
    <Chip tone={impactTone(status)} dot>
      {IMPACT_LABEL[status]}
    </Chip>
  );
}

export function TaskStatusChip({ status }: { status: TaskStatus }) {
  return (
    <Chip tone={taskTone(status)} dot>
      {TASK_LABEL[status]}
    </Chip>
  );
}

export function PriorityChip({ priority }: { priority: Priority }) {
  if (priority === "low" || priority === "medium") {
    return (
      <span className="inline-flex items-center gap-1 text-dense text-ink-3">
        <span
          className="size-1.5 rounded-full"
          style={{
            background: priority === "medium" ? "#a5a3b8" : "#7a788e",
          }}
        />
        {PRIORITY_LABEL[priority]}
      </span>
    );
  }
  return (
    <Chip tone={priorityTone(priority)}>
      {priority === "critical" && <AlertTriangle size={10} />}
      {PRIORITY_LABEL[priority]}
    </Chip>
  );
}

export function ReadinessChip({ readiness }: { readiness: Readiness }) {
  return (
    <Chip tone={readinessTone(readiness.state)} dot>
      {readiness.label}
    </Chip>
  );
}

export function DeptTag({ department }: { department?: Department }) {
  if (!department) return <span className="text-ink-3">—</span>;
  return (
    <span className="inline-flex items-center gap-1.5 text-dense text-ink-2">
      <span
        className="size-[5px] rounded-full"
        style={{ background: department.tone }}
      />
      {department.name}
    </span>
  );
}

export function UserCell({
  user,
  meta,
  size = 22,
}: {
  user?: User;
  meta?: ReactNode;
  size?: number;
}) {
  if (!user) {
    return (
      <span className="inline-flex items-center gap-2 text-dense text-ink-3">
        <span className="flex size-[22px] items-center justify-center rounded-full border border-dashed border-line-strong">
          <Minus size={10} />
        </span>
        Unassigned
      </span>
    );
  }
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Avatar user={user} size={size} />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-dense font-medium">{user.name}</span>
        {meta && (
          <span className="block truncate text-meta text-ink-3">
            {meta}
          </span>
        )}
      </span>
    </span>
  );
}

export function PageHeader({
  kicker,
  title,
  description,
  actions,
  children,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {kicker && <div className="kicker mb-2">{kicker}</div>}
          <h1 className="text-page font-semibold">{title}</h1>
          {description && (
            <p className="mt-2 max-w-[680px] text-body text-ink-3">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-none items-center gap-2">{actions}</div>
        )}
      </div>
      {children}
    </header>
  );
}

export function LifecycleRail({
  change,
  compact = false,
}: {
  change: Change;
  compact?: boolean;
}) {
  const current = stageIndex(change.status);
  const halted = change.status === "rejected" || change.status === "cancelled";
  const progress = (current / (CHANGE_STAGES.length - 1)) * 100;
  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="relative h-[3px] w-24 overflow-hidden rounded-full bg-sunken">
          <div
            className={cn(
              "absolute inset-y-0 left-0 rounded-full",
              halted ? "bg-blocked" : "bg-accent",
            )}
            style={{ width: `${Math.max(8, progress)}%` }}
          />
        </div>
        <span className="text-meta text-ink-3">
          {halted ? "Halted" : CHANGE_STAGES[current].label}
        </span>
      </div>
    );
  }
  return (
    <div className="relative">
      <div className="absolute left-0 right-0 top-[9px] h-px bg-line" />
      <div
        className={cn(
          "absolute left-0 top-[9px] h-px",
          halted ? "bg-blocked" : "bg-accent",
        )}
        style={{ width: `${progress}%` }}
      />
      <ol className="relative flex justify-between">
        {CHANGE_STAGES.map((stage, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li
              key={stage.key}
              className="flex min-w-0 flex-col items-start gap-2"
              style={{ width: `${100 / CHANGE_STAGES.length}%` }}
            >
              <span
                className={cn(
                  "flex size-[19px] items-center justify-center rounded-full border text-micro",
                  done &&
                    !halted &&
                    "border-accent bg-accent text-white",
                  done && halted && "border-blocked bg-blocked text-white",
                  active &&
                    "border-accent bg-surface ring-[3px] ring-surface",
                  !done && !active && "border-line-strong bg-surface",
                )}
              >
                {done ? (
                  halted ? (
                    <XCircle size={11} />
                  ) : (
                    <Check size={11} strokeWidth={2.6} />
                  )
                ) : active ? (
                  <span className="size-[6px] rounded-full bg-accent" />
                ) : null}
              </span>
              <span
                className={cn(
                  "truncate text-meta",
                  active
                    ? "font-semibold text-ink"
                    : done
                      ? "text-ink-2"
                      : "text-ink-3",
                )}
              >
                {stage.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const eventIcon: Record<ChangeEventType, ReactNode> = {
  created: <FilePlus2 size={12} />,
  submitted: <Send size={12} />,
  impact_added: <ScanSearch size={12} />,
  impact_validated: <CircleCheck size={12} />,
  impact_rejected: <CircleSlash size={12} />,
  impact_reopened: <RotateCcw size={12} />,
  task_created: <ListPlus size={12} />,
  task_assigned: <UserPlus size={12} />,
  task_updated: <PencilLine size={12} />,
  task_submitted: <Upload size={12} />,
  task_approved: <BadgeCheck size={12} />,
  task_changes_requested: <RotateCcw size={12} />,
  evidence_added: <Paperclip size={12} />,
  approval_requested: <Stamp size={12} />,
  approval_approved: <Stamp size={12} />,
  approval_rejected: <Stamp size={12} />,
  exception_authorized: <ShieldAlert size={12} />,
  released: <Rocket size={12} />,
  implemented: <Factory size={12} />,
  closed: <Archive size={12} />,
  rejected: <XCircle size={12} />,
  returned: <Undo2 size={12} />,
  document_added: <FileText size={12} />,
};

function eventTone(type: ChangeEventType): Tone {
  if (type.includes("reject") || type === "exception_authorized") return "critical";
  if (
    type === "released" ||
    type === "closed" ||
    type === "task_approved" ||
    type === "impact_validated" ||
    type === "approval_approved"
  )
    return "good";
  if (type === "task_submitted" || type === "approval_requested")
    return "info";
  if (type === "task_changes_requested" || type === "returned") return "warn";
  return "neutral";
}

export function ActivityFeed({
  events,
  limit,
  dense = false,
  showChange = false,
}: {
  events: ChangeEvent[];
  limit?: number;
  dense?: boolean;
  showChange?: boolean;
}) {
  const users = useDemo((s) => s.users);
  const changes = useDemo((s) => s.changes);
  const shown = limit ? events.slice(0, limit) : events;
  if (shown.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-dense text-ink-3">
        No activity recorded yet.
      </div>
    );
  }
  return (
    <ol className={cn(dense ? "px-3" : "px-4")}>
      {shown.map((e) => {
        const actor = users.find((u) => u.id === e.actorId);
        const change = changes.find((c) => c.id === e.changeId);
        const tone = eventTone(e.type);
        return (
          <li
            key={e.id}
            className={cn(
              "relative flex gap-3 border-b border-line/70 py-2.5 last:border-0",
              dense && "py-2",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex size-[22px] flex-none items-center justify-center rounded-full",
                tone === "good" && "bg-ready-soft text-ready",
                tone === "critical" && "bg-blocked-soft text-blocked",
                tone === "warn" && "bg-risk-soft text-risk",
                tone === "info" && "bg-info-soft text-info",
                tone === "neutral" && "bg-sunken text-ink-3",
              )}
            >
              {eventIcon[e.type]}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 text-dense leading-snug">
                  <span className="font-semibold">{actor?.name ?? "System"}</span>{" "}
                  <span className="text-ink-2">{e.summary}</span>
                  {showChange && change && (
                    <>
                      {" "}
                      <Link
                        to={`/changes/${change.id}`}
                        className="id hover:text-accent-ink"
                      >
                        {change.code}
                      </Link>
                    </>
                  )}
                </div>
                <span className="flex-none pt-0.5 text-meta text-ink-3">
                  {timeAgo(e.at)}
                </span>
              </div>
              {e.detail && (
                <div className="mt-0.5 truncate text-dense text-ink-3">
                  {e.detail}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ReadinessSummaryCard({
  readiness,
  change,
  compact = false,
}: {
  readiness: Readiness;
  change: Change;
  compact?: boolean;
}) {
  const failed = readiness.gates.filter((g) => !g.passed && !g.waivedBy);
  return (
    <Panel className="overflow-hidden">
      <div className="border-b border-line px-4 py-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="kicker">Production readiness</div>
            <div className="mt-1.5 flex items-center gap-2">
              <ReadinessChip readiness={readiness} />
            </div>
          </div>
          <div className="text-right">
            <div
              className={cn(
                "font-mono text-page leading-none",
                readiness.state === "blocked"
                  ? "text-blocked"
                  : readiness.state === "at_risk"
                    ? "text-risk"
                    : "text-ready",
              )}
            >
              {readiness.gates.filter((g) => g.passed || g.waivedBy).length}
              <span className="text-ink-3">/{readiness.gates.length}</span>
            </div>
            <div className="mt-1 text-meta text-ink-3">gates clear</div>
          </div>
        </div>
        <p className="mt-2.5 text-dense leading-relaxed text-ink-3">
          {readiness.summary}
        </p>
      </div>
      <div className="px-4 py-2.5">
        {readiness.gates.map((g) => (
          <div
            key={g.key}
            className="flex items-center gap-2 py-[5px] text-dense"
          >
            <span
              className={cn(
                "flex size-[15px] flex-none items-center justify-center rounded-full",
                g.waivedBy
                  ? "bg-risk-soft text-risk"
                  : g.passed
                    ? "bg-ready-soft text-ready"
                    : g.required
                      ? "bg-blocked-soft text-blocked"
                      : "bg-risk-soft text-risk",
              )}
            >
              {g.waivedBy ? (
                <ShieldAlert size={9} />
              ) : g.passed ? (
                <Check size={9} strokeWidth={3} />
              ) : (
                <AlertTriangle size={9} />
              )}
            </span>
            <span
              className={cn(
                "min-w-0 flex-1 truncate",
                !g.passed && !g.waivedBy && g.required
                  ? "text-ink"
                  : "text-ink-2",
              )}
            >
              {g.label}
            </span>
            {!g.passed && !g.waivedBy ? (
              <span className="font-mono text-meta text-ink-3">
                {g.blockers.length}
              </span>
            ) : g.waivedBy ? (
              <span className="text-meta font-medium text-risk">waived</span>
            ) : (
              <span className="font-mono text-meta text-ink-3">
                {g.done}/{g.total}
              </span>
            )}
          </div>
        ))}
      </div>
      {failed.length > 0 && !compact && (
        <div className="border-t border-line bg-raised px-4 py-2.5">
          <div className="text-dense leading-relaxed text-ink-3">
            Release requires every mandatory gate and a separate release decision.
          </div>
        </div>
      )}
      <div className="border-t border-line px-4 py-2.5">
        <Link
          to={`/readiness/${change.id}`}
          className="text-dense font-semibold text-ink hover:text-accent-ink"
        >
          Open readiness review →
        </Link>
      </div>
    </Panel>
  );
}

export function MetaGrid({
  items,
}: {
  items: Array<{ label: string; value: ReactNode }>;
}) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3.5 md:grid-cols-4">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-meta uppercase tracking-[0.1em] text-ink-3">
            {item.label}
          </dt>
          <dd className="mt-1 text-dense leading-snug">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SiteTags({
  sites,
  siteIds,
}: {
  sites: Array<{ id: string; code: string; name: string }>;
  siteIds: string[];
}) {
  return (
    <span className="flex flex-wrap gap-1">
      {siteIds.map((id) => {
        const site = sites.find((s) => s.id === id);
        return (
          <span
            key={id}
            className="inline-flex h-[19px] items-center rounded border border-line bg-raised px-1.5 font-mono text-micro text-ink-2"
            title={site?.name}
          >
            {site?.code ?? id}
          </span>
        );
      })}
    </span>
  );
}

export function SuggestedTag({
  confidence,
}: {
  confidence?: "high" | "medium" | "low";
}) {
  return (
    <span className="inline-flex items-center gap-1 text-meta font-medium text-info">
      <Sparkles size={10} />
      Suggested
      {confidence && (
        <span className="font-normal text-ink-3">· {confidence} confidence</span>
      )}
    </span>
  );
}

export function DueCell({
  date,
  done,
}: {
  date: string;
  done?: boolean;
}) {
  const overdue = !done && isDueOverdue(date);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap text-dense",
        overdue ? "font-semibold text-blocked" : "text-ink-2",
      )}
    >
      {overdue && <AlertTriangle size={11} />}
      {formatDate(date)}
    </span>
  );
}

export function OverdueBadge({ date }: { date: string }) {
  if (!isDueOverdue(date)) return null;
  return (
    <span className="text-meta font-semibold text-blocked">{dueLabel(date)}</span>
  );
}

export function TaskProgress({ tasks }: { tasks: ImplementationTask[] }) {
  const active = tasks.filter((t) => t.status !== "cancelled");
  const approved = active.filter((t) => t.status === "approved").length;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative h-[3px] w-14 overflow-hidden rounded-full bg-sunken">
        <span
          className="absolute inset-y-0 left-0 rounded-full bg-ready"
          style={{
            width: active.length ? `${(approved / active.length) * 100}%` : "0%",
          }}
        />
      </span>
      <span className="font-mono text-meta text-ink-3">
        {approved}/{active.length}
      </span>
    </span>
  );
}

export function ImpactCategoryTag({ impact }: { impact: Impact }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-dense text-ink-2">
      <span className="font-mono text-micro tracking-wider text-ink-3">
        {impact.category === "manufacturing"
          ? "MFG"
          : impact.category === "quality"
            ? "QLT"
            : impact.category === "materials"
              ? "MAT"
              : impact.category === "procurement"
                ? "PRC"
                : impact.category === "production"
                  ? "PRD"
                  : "SUP"}
      </span>
      {CATEGORY_LABEL[impact.category]}
    </span>
  );
}

export function TaskLink({
  task,
  changeId,
}: {
  task: ImplementationTask;
  changeId: string;
}) {
  return (
    <Link
      to={`/tasks/${task.id}`}
      className="text-dense font-medium hover:text-accent-ink"
    >
      {task.title}
      <span className="ml-1.5 font-mono text-micro text-ink-3">{task.id}</span>
      <span className="sr-only"> in change {changeId}</span>
    </Link>
  );
}

export function ChangeTitleLink({ change }: { change: Change }) {
  return (
    <Link to={`/changes/${change.id}`} className="group block min-w-0">
      <div className="flex items-center gap-2">
        <span className="id group-hover:text-accent-ink">{change.code}</span>
        <PriorityChip priority={change.priority} />
      </div>
      <div className="mt-0.5 truncate text-body font-medium leading-snug group-hover:text-accent-ink">
        {change.title}
      </div>
      <div className="mt-0.5 truncate text-meta text-ink-3">
        {change.componentCode} · {change.component}
      </div>
    </Link>
  );
}

export function SummaryStat({
  label,
  value,
  meta,
  tone = "neutral",
  icon,
  onClick,
}: {
  label: string;
  value: ReactNode;
  meta?: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        "group flex min-w-0 flex-col items-start px-4 py-3 text-left transition-colors first:pl-5 last:pr-5",
        onClick && "hover:bg-raised",
      )}
    >
      <span className="flex items-center gap-1.5 text-micro font-semibold uppercase tracking-[0.09em] text-ink-3">
        {icon && <span className="opacity-70">{icon}</span>}
        {label}
      </span>
      <span className="mt-1.5 flex items-baseline gap-2">
        <span
          className={cn(
            "stat-num",
            tone === "critical" && "text-blocked",
            tone === "warn" && "text-risk",
            tone === "good" && "text-ready",
            tone === "accent" && "text-accent-ink",
          )}
        >
          {value}
        </span>
        {meta && <span className="text-meta text-ink-3">{meta}</span>}
      </span>
    </button>
  );
}

export function PermissionNote({ children }: { children: ReactNode }) {
  return (
    <div className="text-meta text-ink-3">{children}</div>
  );
}

export function TaskActionHint({
  task,
  user,
}: {
  task: ImplementationTask;
  user: User;
}) {
  if (canReviewTask(user, task) && task.status === "submitted") {
    return <Chip tone="info">Review required</Chip>;
  }
  if (canCompleteTask(user, task) && task.status !== "approved") {
    return <Chip tone="accent">Your action</Chip>;
  }
  return null;
}

export function BlockerCount({ count }: { count: number }) {
  if (count === 0)
    return <span className="text-dense text-ink-3">None</span>;
  return (
    <span className="inline-flex items-center gap-1 text-dense font-medium text-blocked">
      <AlertTriangle size={11} />
      {plural(count, "blocker")}
    </span>
  );
}
