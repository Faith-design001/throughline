import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useCurrentUser, useDemo } from "../lib/store";
import { computeReadiness } from "../lib/readiness";
import {
  CHANGE_STAGES,
  type Change,
  type ChangeStatus,
  type Readiness,
} from "../lib/types";
import {
  cn,
  dayDiff,
  dueLabel,
  formatDate,
  isDueOverdue,
  plural,
  timeAgo,
  type Tone,
} from "../lib/utils";
import {
  ChangeStatusChip,
  PriorityChip,
} from "../components/pieces";
import { Avatar, Chip, Panel } from "../components/ui";

interface PriorityRow {
  key: string;
  changeId: string;
  code: string;
  title: string;
  action: string;
  label: string;
  tone: Tone;
  to: string;
}

const PRIORITY_ORDER: Record<Change["priority"], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const pad = (n: number) => String(n).padStart(2, "0");

export function DashboardPage() {
  const changes = useDemo((s) => s.changes);
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const policy = useDemo((s) => s.org.policy);
  const user = useCurrentUser();
  const navigate = useNavigate();

  const readinessMap = useMemo(() => {
    const m = new Map<string, Readiness>();
    for (const c of changes) {
      m.set(c.id, computeReadiness(c, policy, departments));
    }
    return m;
  }, [changes, policy, departments]);

  /* Pipeline: everything still moving through the lifecycle, including drafts. */
  const openChanges = changes.filter(
    (c) => !["closed", "rejected", "cancelled", "implemented"].includes(c.status),
  );

  const stageCounts = CHANGE_STAGES.map((stage, i) => ({
    ...stage,
    count: openChanges.filter(
      (c) => CHANGE_STAGES.findIndex((s) => s.statuses.includes(c.status as never)) === i,
    ).length,
  }));
  const stagesInFlight = stageCounts.filter((s) => s.count > 0).length;

  const openTasks = changes.flatMap((c) =>
    c.tasks.filter((t) => t.status !== "approved" && t.status !== "cancelled"),
  );
  const overdueTasks = openTasks.filter(
    (t) => new Date(t.dueDate).getTime() < Date.now(),
  );
  const overdueTeams = new Set(overdueTasks.map((t) => t.departmentId)).size;

  const allTasks = changes.flatMap((c) => c.tasks);

  const submittedTasks = allTasks.filter((t) => t.status === "submitted");
  const pendingApprovals = changes.flatMap((c) =>
    c.approvals
      .filter((a) => a.status === "pending")
      .map((a) => ({ change: c, approval: a })),
  );
  const awaitingReview = submittedTasks.length + pendingApprovals.length;
  const decisionsDue = pendingApprovals.filter(({ change }) => {
    const d = dayDiff(change.targetDate);
    return d >= 0 && d <= 7;
  }).length;

  const allEvents = changes
    .flatMap((c) => c.events)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const prevMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() - 1,
    1,
  ).getTime();
  const verifiedEvents = allEvents.filter((e) => e.type === "task_approved");
  const verifiedThisMonth = verifiedEvents.filter(
    (e) => new Date(e.at).getTime() >= monthStart,
  ).length;
  const verifiedLastMonth = verifiedEvents.filter((e) => {
    const at = new Date(e.at).getTime();
    return at >= prevMonthStart && at < monthStart;
  }).length;
  const verifiedDelta = verifiedThisMonth - verifiedLastMonth;
  const lastMonthName = new Intl.DateTimeFormat("en-US", {
    month: "long",
  }).format(new Date(now.getFullYear(), now.getMonth() - 1, 1));

  const lateStage = openChanges.filter((c) =>
    ["under_readiness", "awaiting_release", "awaiting_implementation"].includes(
      c.status,
    ),
  );
  const blockedChanges = lateStage.filter(
    (c) => readinessMap.get(c.id)?.state === "blocked",
  );

  const sortedActive = [...openChanges].sort(
    (a, b) =>
      PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
      new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime(),
  );

  /* ------------------------------- your priorities ------------------------------ */
  const priorityRows: PriorityRow[] = [];
  const seenChanges = new Set<string>();
  const pushPriority = (row: PriorityRow) => {
    if (priorityRows.length >= 3 || seenChanges.has(row.changeId)) return;
    seenChanges.add(row.changeId);
    priorityRows.push(row);
  };

  const myTaskRows = changes
    .flatMap((change) =>
      change.tasks
        .filter(
          (t) =>
            (t.assigneeId === user.id || t.reviewerId === user.id) &&
            !["approved", "cancelled"].includes(t.status),
        )
        .map((task) => ({ change, task })),
    )
    .sort((a, b) => {
      const rank = (status: string) =>
        status === "submitted" ? 0 : status === "blocked" ? 1 : 2;
      return (
        rank(a.task.status) - rank(b.task.status) ||
        new Date(a.task.dueDate).getTime() - new Date(b.task.dueDate).getTime()
      );
    });

  for (const { change, task } of myTaskRows) {
    const overdue = isDueOverdue(task.dueDate);
    const status =
      task.status === "submitted"
        ? { label: "In review", tone: "info" as Tone }
        : task.status === "blocked"
          ? { label: "Blocked", tone: "critical" as Tone }
          : overdue
            ? { label: dueLabel(task.dueDate), tone: "critical" as Tone }
            : {
                label: dueLabel(task.dueDate),
                tone: (dayDiff(task.dueDate) <= 1 ? "warn" : "neutral") as Tone,
              };
    pushPriority({
      key: task.id,
      changeId: change.id,
      code: change.code,
      title: change.title,
      action: task.title,
      label: status.label,
      tone: status.tone,
      to: `/tasks/${task.id}`,
    });
  }

  for (const { change, approval } of pendingApprovals) {
    if (approval.actorId !== user.id) continue;
    pushPriority({
      key: approval.id,
      changeId: change.id,
      code: change.code,
      title: change.title,
      action:
        approval.type === "release"
          ? "Authorize release for the requested effectivity"
          : "Record department sign-off against the impact assessment",
      label: "Decision",
      tone: "warn",
      to: "/approvals",
    });
  }

  for (const c of blockedChanges) {
    pushPriority({
      key: `blocked-${c.id}`,
      changeId: c.id,
      code: c.code,
      title: c.title,
      action: "Clear mandatory readiness gates before release",
      label: "Blocked",
      tone: "critical",
      to: `/readiness/${c.id}`,
    });
  }

  for (const c of sortedActive) {
    pushPriority({
      key: `active-${c.id}`,
      changeId: c.id,
      code: c.code,
      title: c.title,
      action: "Confirm requested effectivity and release plan",
      label: formatDate(c.targetDate),
      tone: "neutral",
      to: `/changes/${c.id}`,
    });
  }

  /* --------------------------------- workload ---------------------------------- */
  const workload = departments
    .map((dept) => {
      const tasks = allTasks.filter(
        (t) => t.departmentId === dept.id && t.status !== "cancelled",
      );
      const approved = tasks.filter((t) => t.status === "approved").length;
      const open = tasks.length - approved;
      const overdue = tasks.filter(
        (t) =>
          t.status !== "approved" &&
          new Date(t.dueDate).getTime() < Date.now(),
      ).length;
      return {
        dept,
        total: tasks.length,
        approved,
        open,
        overdue: Math.min(overdue, open),
      };
    })
    .filter((d) => d.total > 0)
    .sort((a, b) => b.open - a.open)
    .slice(0, 3);

  const recentEvents = allEvents.slice(0, 5);

  const kpis = [
    {
      label: "Active changes",
      value: openChanges.length,
      caption: `Across ${plural(stagesInFlight, "lifecycle stage")}`,
      to: "/changes",
    },
    {
      label: "Awaiting review",
      value: awaitingReview,
      caption:
        decisionsDue > 0
          ? `${plural(decisionsDue, "decision")} due this week`
          : "Review queue is clear",
      to: "/approvals",
    },
    {
      label: "Overdue actions",
      value: overdueTasks.length,
      caption:
        overdueTeams === 1
          ? "1 team needs your support"
          : `${overdueTeams} teams need your support`,
      to: "/tasks?filter=overdue",
    },
    {
      label: "Verified this month",
      value: verifiedThisMonth,
      caption:
        verifiedThisMonth === 0 && verifiedLastMonth === 0
          ? "No completions recorded yet"
          : `${verifiedDelta >= 0 ? "+" : ""}${verifiedDelta} compared with ${lastMonthName}`,
      to: "/history",
    },
  ];

  return (
    <div className="fade-up space-y-4">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(4,215px)]">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            to={kpi.to}
            className="group relative flex h-[114px] flex-col overflow-hidden rounded-[6px] border border-line-strong bg-surface px-4 pb-[8px] pt-[12px] transition-colors hover:border-accent-line"
          >
            <span className="text-[13px] font-medium leading-none text-ink">
              {kpi.label}
            </span>
            <span className="mt-[8px] text-[11px] leading-none text-ink-2">
              {kpi.caption}
            </span>
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-[55px] h-px bg-line-strong"
            />
            <span className="mt-auto text-[32px] font-semibold leading-none tracking-[-0.045em] tabular-nums">
              {pad(kpi.value)}
            </span>
          </Link>
        ))}
      </section>

      <Panel className="overflow-hidden px-4 pb-[19px] pt-[28px]">
        <div className="flex items-center justify-between gap-4">
          <span className="kicker">Change lifecycle</span>
          <span className="text-[11px] leading-[15px] text-ink-2">
            <span className="font-mono font-semibold text-ink">
              {pad(openChanges.length)}
            </span>{" "}
            active changes
          </span>
        </div>
        <div className="scroll-thin -mx-1 mt-[33px] overflow-x-auto px-1">
          <div className="grid min-w-[700px] grid-cols-6 gap-[22px]">
            {stageCounts.map((stage) => (
              <div key={stage.key} className="min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[13px] leading-[17px] text-ink-2">
                    {stage.label}
                  </span>
                  <span className="flex-none font-mono text-[22px] font-semibold leading-none tracking-[-0.03em] text-ink">
                    {pad(stage.count)}
                  </span>
                </div>
                <div className="mt-[16px] h-[14px] overflow-hidden rounded-[3px]">
                  <div
                    className={cn(
                      "h-full rounded-[3px]",
                      stage.count === 0 ? "bg-line" : "lifecycle-fill",
                    )}
                    style={{ width: stage.count === 0 ? "3px" : "100%" }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_346px]">
        <div className="min-w-0 space-y-[17px]">
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-line-strong px-4 py-[22px]">
              <span className="kicker">Your priorities</span>
              <Link
                to="/my-tasks"
                className="flex flex-none items-center gap-1 text-dense font-medium text-ink-2 hover:text-accent-ink"
              >
                View my work <ArrowRight size={11} />
              </Link>
            </div>
            {priorityRows.length === 0 ? (
              <div className="px-4 py-10 text-center text-dense text-ink-3">
                Nothing assigned to you right now.
              </div>
            ) : (
              <div>
                {priorityRows.map((row) => (
                  <Link
                    key={row.key}
                    to={row.to}
                    className="flex h-[70px] items-start gap-3 overflow-hidden px-4 pt-[5px] transition-colors hover:bg-white/[0.035]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="id text-[11px] text-ink-3">{row.code}</span>
                      <span className="mt-[2px] block truncate text-body font-semibold leading-snug">
                        {row.title}
                      </span>
                      <span className="mt-[2px] block truncate text-[11px] leading-[15px] text-ink-3">
                        {row.action}
                      </span>
                    </span>
                    <Chip tone={row.tone} className="mt-1 flex-none">
                      {row.label}
                    </Chip>
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-line-strong bg-paper px-4 py-3">
              <div className="min-w-0">
                <div className="kicker">Active changes</div>
                <div className="mt-[6px] text-[11px] leading-[15px] text-ink-3">
                  {openChanges.length} active · {blockedChanges.length} blocked ·
                  Sorted by priority
                </div>
              </div>
              <Link
                to="/changes"
                className="flex flex-none items-center gap-1 text-dense font-medium text-ink-2 hover:text-accent-ink"
              >
                All changes <ArrowRight size={11} />
              </Link>
            </div>
            <div>
              <table className="w-full table-fixed border-collapse text-left">
                <thead>
                  <tr className="border-b border-line-strong">
                    <th className="px-4 py-[18px] text-micro font-semibold uppercase tracking-[0.1em] text-ink-3">
                      Changes
                    </th>
                    <th className="w-[150px] px-4 py-[18px] text-right text-micro font-semibold uppercase tracking-[0.1em] text-ink-3">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedActive.slice(0, 6).map((c) => (
                    <tr
                      key={c.id}
                      className="cursor-pointer border-b border-line-soft/80 transition-colors last:border-0 hover:bg-white/[0.04]"
                      onClick={() => navigate(`/changes/${c.id}`)}
                    >
                      <td className="px-4 py-3">
                        <Link
                          to={`/changes/${c.id}`}
                          className="flex min-w-0 items-start gap-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="mt-0.5 flex-none">
                            <PriorityChip priority={c.priority} />
                          </span>
                          <span className="min-w-0 overflow-hidden">
                            <span className="flex items-center gap-2">
                              <span className="id group-hover:text-accent-ink">
                                {c.code}
                              </span>
                              <span className="truncate text-micro text-ink-3">
                                rev {c.previousRevision} → {c.proposedRevision}
                              </span>
                            </span>
                            <span className="mt-0.5 block truncate text-dense font-medium leading-snug">
                              {c.title}
                            </span>
                            <span className="mt-0.5 block truncate text-micro text-ink-3">
                              {c.componentCode} · {c.component} · requested
                              effectivity {formatDate(c.targetDate)}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <ChangeStatusChip status={c.status as ChangeStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="min-w-0 space-y-4">
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between px-4 py-[24px]">
              <span className="kicker">Team workload</span>
            </div>
            <div className="px-4">
              {workload.map(({ dept, total, approved, open, overdue }) => {
                const openNotOverdue = Math.max(0, open - overdue);
                return (
                  <div key={dept.id} className="pb-[17px]">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-dense text-ink-2">
                        {dept.name}
                      </span>
                      <span className="flex-none font-mono text-meta text-ink-3">
                        {open}/{total} actions
                      </span>
                    </div>
                    <div className="mt-[10px] flex h-[6px] w-full gap-[2px] overflow-hidden rounded-full bg-sunken">
                      <span
                        className="h-full bg-accent"
                        style={{ width: `${(approved / total) * 100}%` }}
                      />
                      <span
                        className="h-full bg-[#8b7bff]"
                        style={{ width: `${(openNotOverdue / total) * 100}%` }}
                      />
                      <span
                        className="h-full bg-risk"
                        style={{ width: `${(overdue / total) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between gap-4 border-b border-line-strong px-4 py-[20px]">
              <span className="kicker">Recent activity</span>
              <Link
                to="/history"
                className="flex flex-none items-center gap-1 text-dense font-medium text-ink-2 hover:text-accent-ink"
              >
                Full history <ArrowRight size={11} />
              </Link>
            </div>
            <div className="px-4">
              {recentEvents.map((event) => {
                const actor = users.find((u) => u.id === event.actorId);
                const change = changes.find((c) => c.id === event.changeId);
                return (
                  <Link
                    key={event.id}
                    to={change ? `/changes/${change.id}` : "/history"}
                    className="flex gap-2.5 py-2 hover:bg-white/[0.03]"
                  >
                    <Avatar user={actor} size={22} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-dense leading-snug">
                        <span className="font-semibold">
                          {actor?.name ?? "System"}
                        </span>{" "}
                        <span className="text-ink-2">{event.summary}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-micro text-ink-3">
                        {change ? `${change.code} · ${change.title}` : "Workspace"}
                        {event.detail ? ` — ${event.detail}` : ""}
                      </span>
                    </span>
                    <span className="flex-none pt-0.5 text-micro text-ink-3">
                      {timeAgo(event.at)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
