import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Inbox,
  ListChecks,
  ShieldCheck,
} from "lucide-react";
import { useCurrentUser, useDemo } from "../lib/store";
import type { Change, ImplementationTask, TaskStatus } from "../lib/types";
import { cn, dueLabel, formatDate, isDueOverdue, plural } from "../lib/utils";
import {
  ChangeStatusChip,
  DeptTag,
  DueCell,
  PageHeader,
  PriorityChip,
  TaskStatusChip,
} from "../components/pieces";
import {
  Button,
  Chip,
  EmptyState,
  Panel,
  PanelHead,
  SearchInput,
  Segmented,
} from "../components/ui";

interface Row {
  change: Change;
  task: ImplementationTask;
}

type View = "mine" | "review" | "all-open" | "done";

const ACTIVE: TaskStatus[] = [
  "not_started",
  "in_progress",
  "blocked",
  "changes_requested",
  "submitted",
];

export function MyTasksPage() {
  const user = useCurrentUser();
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const changes = useDemo((s) => s.changes);
  const navigate = useNavigate();
  const [view, setView] = useState<View>("mine");
  const [query, setQuery] = useState("");

  const all: Row[] = useMemo(
    () => changes.flatMap((change) => change.tasks.map((task) => ({ change, task }))),
    [changes],
  );

  const myOpen = all.filter(
    ({ task }) =>
      task.assigneeId === user.id &&
      task.status !== "approved" &&
      task.status !== "cancelled",
  );
  const myReview = all.filter(
    ({ task }) => task.reviewerId === user.id && task.status === "submitted",
  );
  const myDone = all.filter(
    ({ task }) =>
      (task.assigneeId === user.id || task.reviewerId === user.id) &&
      (task.status === "approved" || task.status === "cancelled"),
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source =
      view === "review"
        ? myReview
        : view === "done"
          ? myDone
          : view === "all-open"
            ? all.filter((r) => ACTIVE.includes(r.task.status))
            : myOpen;
    return source
      .filter(({ change, task }) => {
        if (!q) return true;
        return (
          task.title.toLowerCase().includes(q) ||
          task.id.toLowerCase().includes(q) ||
          change.code.toLowerCase().includes(q) ||
          change.title.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const due =
          new Date(a.task.dueDate).getTime() - new Date(b.task.dueDate).getTime();
        if (due !== 0) return due;
        return a.task.title.localeCompare(b.task.title);
      });
  }, [all, myOpen, myReview, myDone, view, query]);

  const overdue = myOpen.filter((r) => isDueOverdue(r.task.dueDate));
  const dueSoon = myOpen.filter(
    (r) =>
      !isDueOverdue(r.task.dueDate) &&
      new Date(r.task.dueDate).getTime() - Date.now() < 3 * 86_400_000,
  );

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Personal queue"
        title="My actions"
        description={`Work assigned to ${user.name}. Only actions with an owner and a due date.`}
        actions={
          <Button variant="primary" onClick={() => navigate("/tasks")}>
            <ListChecks size={13} />
            All actions
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <FocusCard
          tone="critical"
          icon={<Clock3 size={14} />}
          label="Overdue"
          value={overdue.length}
          detail={
            overdue[0]
              ? `${overdue[0].change.code} · ${dueLabel(overdue[0].task.dueDate)}`
              : "No overdue work"
          }
        />
        <FocusCard
          tone="warn"
          icon={<ShieldCheck size={14} />}
          label="Awaiting your review"
          value={myReview.length}
          detail={
            myReview[0]
              ? `${myReview[0].change.code} · ${myReview[0].task.title}`
              : "No reviews pending"
          }
        />
        <FocusCard
          tone="neutral"
          icon={<CheckCircle2 size={14} />}
          label="Due in 3 days"
          value={dueSoon.length}
          detail={
            dueSoon[0]
              ? `${dueSoon[0].change.code} · ${formatDate(dueSoon[0].task.dueDate)}`
              : "No near-term deadlines"
          }
        />
      </div>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "mine", label: "Assigned to me", count: myOpen.length },
              { value: "review", label: "Needs my review", count: myReview.length },
              {
                value: "all-open",
                label: "All open",
                count: all.filter((r) => ACTIVE.includes(r.task.status)).length,
              },
              { value: "done", label: "Approved / closed", count: myDone.length },
            ]}
          />
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search my actions…"
            className="w-[240px]"
          />
        </div>

        <div className="px-4 py-2 text-meta text-ink-3">
          {plural(filtered.length, "action")} · {view === "mine" ? "items where you are the assignee" : view === "review" ? "submitted work awaiting your decision" : view === "done" ? "completed actions" : "open actions across all changes"}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Inbox size={15} />}
            title={view === "review" ? "No reviews waiting" : "No actions in this view"}
            description={
              view === "review"
                ? "When someone submits work you review, it will appear here with its evidence."
                : "Actions you own will show up with their change, due date, and required evidence."
            }
          />
        ) : (
          <div className="overflow-x-auto border-t border-line">
            <table className="table-wrap">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Change</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Due</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {filtered.map(({ change, task }) => {
                  const dept = departments.find((d) => d.id === task.departmentId);
                  const overdue =
                    task.status !== "approved" &&
                    task.status !== "cancelled" &&
                    isDueOverdue(task.dueDate);
                  const reviewer = users.find((u) => u.id === task.reviewerId);
                  return (
                    <tr
                      key={task.id}
                      data-clickable="true"
                      onClick={() => navigate(`/tasks/${task.id}`)}
                    >
                      <td className="max-w-[360px]">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-micro text-ink-3">
                            {task.id}
                          </span>
                          <PriorityChip priority={task.priority} />
                          {task.status === "submitted" && task.reviewerId === user.id && (
                            <Chip tone="info">Review requested</Chip>
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-body font-medium">
                          {task.title}
                        </div>
                        <div className="mt-0.5 truncate text-meta text-ink-3">
                          {task.status === "submitted"
                            ? `Awaiting ${reviewer?.name ?? "reviewer"}`
                            : task.completionNotes || task.description}
                        </div>
                      </td>
                      <td className="max-w-[230px]">
                        <div className="flex items-center gap-2">
                          <span className="id">{change.code}</span>
                          <ChangeStatusChip status={change.status} />
                        </div>
                        <div className="mt-0.5 truncate text-dense text-ink-2">
                          {change.title}
                        </div>
                      </td>
                      <td>
                        <DeptTag department={dept} />
                      </td>
                      <td>
                        <TaskStatusChip status={task.status} />
                      </td>
                      <td>
                        {task.status === "approved" ? (
                          <span className="text-dense text-ink-3">
                            {formatDate(task.dueDate)}
                          </span>
                        ) : (
                          <div>
                            <DueCell date={task.dueDate} />
                            {overdue && (
                              <div className="mt-0.5 text-meta font-medium text-blocked">
                                {dueLabel(task.dueDate)}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="text-ink-3">
                        <ArrowRight size={13} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

function FocusCard({
  tone,
  icon,
  label,
  value,
  detail,
}: {
  tone: "critical" | "warn" | "neutral";
  icon: React.ReactNode;
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <Panel className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-meta font-semibold uppercase tracking-[0.08em] text-ink-3">
            {icon}
            {label}
          </div>
          <div
            className={cn(
              "mt-2 text-display font-semibold tabular-nums",
              tone === "critical" && value > 0 && "text-blocked",
              tone === "warn" && value > 0 && "text-risk",
            )}
          >
            {value}
          </div>
        </div>
        <span
          className={cn(
            "mt-0.5 size-2 rounded-full",
            tone === "critical"
              ? value > 0
                ? "bg-blocked"
                : "bg-line-strong"
              : tone === "warn"
                ? value > 0
                  ? "bg-risk"
                  : "bg-line-strong"
                : "bg-line-strong",
          )}
        />
      </div>
      <div className="mt-2 truncate text-dense text-ink-3">{detail}</div>
    </Panel>
  );
}
