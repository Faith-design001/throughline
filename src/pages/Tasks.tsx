import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  FilterX,
  ListChecks,
  Paperclip,
  Plus,
} from "lucide-react";
import { useCurrentUser, useDemo } from "../lib/store";
import type {
  Change,
  DepartmentId,
  ImplementationTask,
  Priority,
  TaskStatus,
} from "../lib/types";
import { PRIORITY_LABEL } from "../lib/types";
import {
  cn,
  dueLabel,
  formatDate,
  isDueOverdue,
  plural,
} from "../lib/utils";
import {
  DeptTag,
  DueCell,
  PageHeader,
  PriorityChip,
  SummaryStat,
  TaskStatusChip,
  UserCell,
} from "../components/pieces";
import {
  Button,
  Chip,
  EmptyState,
  Panel,
  SearchInput,
  Segmented,
  Select,
} from "../components/ui";

type View = "open" | "review" | "overdue" | "blocked" | "completed" | "all";

const OPEN: TaskStatus[] = [
  "not_started",
  "in_progress",
  "blocked",
  "submitted",
  "changes_requested",
];

interface Row {
  change: Change;
  task: ImplementationTask;
}

export function TasksPage() {
  const changes = useDemo((s) => s.changes);
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [view, setView] = useState<View>(() => {
    const f = params.get("filter");
    if (f === "overdue" || f === "review" || f === "completed") return f;
    return "open";
  });
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState<DepartmentId | "all">("all");
  const [assignee, setAssignee] = useState("all");
  const [priority, setPriority] = useState<Priority | "all">("all");

  const rows: Row[] = useMemo(
    () =>
      changes.flatMap((change) =>
        change.tasks.map((task) => ({ change, task })),
      ),
    [changes],
  );

  const isOverdue = (t: ImplementationTask) =>
    t.status !== "approved" &&
    t.status !== "cancelled" &&
    new Date(t.dueDate).getTime() < Date.now();

  const counts = useMemo(() => {
    const open = rows.filter((r) => r.task.status !== "cancelled" &&
      r.task.status !== "approved");
    return {
      open: open.length,
      review: rows.filter((r) => r.task.status === "submitted").length,
      overdue: rows.filter((r) => isOverdue(r.task)).length,
      blocked: rows.filter((r) => r.task.status === "blocked").length,
      mine: open.filter(
        (r) =>
          r.task.assigneeId === user.id || r.task.reviewerId === user.id,
      ).length,
    };
  }, [rows, user.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter(({ change, task }) => {
      const statusOk =
        view === "all"
          ? true
          : view === "completed"
            ? task.status === "approved"
            : view === "blocked"
              ? task.status === "blocked"
              : view === "review"
                ? task.status === "submitted"
                : view === "overdue"
                  ? isOverdue(task)
                  : OPEN.includes(task.status);
      const textOk =
        !q ||
        task.title.toLowerCase().includes(q) ||
        task.id.toLowerCase().includes(q) ||
        change.code.toLowerCase().includes(q) ||
        change.title.toLowerCase().includes(q) ||
        change.componentCode.toLowerCase().includes(q);
      const deptOk = dept === "all" || task.departmentId === dept;
      const assigneeOk =
        assignee === "all" ||
        (assignee === "mine"
          ? task.assigneeId === user.id || task.reviewerId === user.id
          : task.assigneeId === assignee);
      const prioOk = priority === "all" || task.priority === priority;
      return statusOk && textOk && deptOk && assigneeOk && prioOk;
    });
    const order: Record<Priority, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
    };
    return [...list].sort((a, b) => {
      const aOver = isOverdue(a.task) ? 0 : 1;
      const bOver = isOverdue(b.task) ? 0 : 1;
      if (aOver !== bOver) return aOver - bOver;
      const dueDiff =
        new Date(a.task.dueDate).getTime() -
        new Date(b.task.dueDate).getTime();
      if (dueDiff !== 0) return dueDiff;
      return order[a.task.priority] - order[b.task.priority];
    });
  }, [rows, view, query, dept, assignee, priority, user.id]);

  const hasFilters =
    query !== "" || dept !== "all" || assignee !== "all" || priority !== "all";

  const reset = () => {
    setQuery("");
    setDept("all");
    setAssignee("all");
    setPriority("all");
  };

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Cross-department coordination"
        title="Actions"
        description="Every action, owner, and approval state in one queue. Approval is a separate, recorded decision."
        actions={
          <>
            <Button>
              <Download size={13} />
              Export
            </Button>
            <Button onClick={() => navigate("/my-tasks")}>
              <ListChecks size={13} />
              My actions
            </Button>
          </>
        }
      />

      <Panel className="mb-4 overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-line md:grid-cols-5">
          <SummaryStat
            label="Open actions"
            value={counts.open}
            meta="across all changes"
            onClick={() => setView("open")}
          />
          <SummaryStat
            label="Awaiting review"
            value={counts.review}
            tone="info"
            meta="submitted work"
            onClick={() => setView("review")}
          />
          <SummaryStat
            label="Overdue"
            value={counts.overdue}
            tone="critical"
            meta="past due date"
            onClick={() => setView("overdue")}
          />
          <SummaryStat
            label="Blocked"
            value={counts.blocked}
            tone="warn"
            meta="need escalation"
            onClick={() => setView("blocked")}
          />
          <SummaryStat
            label="Involving me"
            value={counts.mine}
            meta={user.name.split(" ")[0]}
            onClick={() => {
              setAssignee("mine");
              setView("open");
            }}
          />
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "open", label: "Open", count: counts.open },
              { value: "review", label: "Review", count: counts.review },
              { value: "overdue", label: "Overdue", count: counts.overdue },
              { value: "blocked", label: "Blocked", count: counts.blocked },
              {
                value: "completed",
                label: "Approved",
                count: rows.filter((r) => r.task.status === "approved").length,
              },
              { value: "all", label: "All", count: rows.length },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search action, change, part…"
              className="w-[230px]"
            />
            <Select
              value={dept}
              onChange={(e) => setDept(e.target.value as DepartmentId | "all")}
              className="h-[32px] w-[178px] text-dense"
              aria-label="Filter by department"
            >
              <option value="all">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              className="h-[32px] w-[150px] text-dense"
              aria-label="Filter by assignee"
            >
              <option value="all">All assignees</option>
              <option value="mine">Involving me</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
            <Select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority | "all")}
              className="h-[32px] w-[118px] text-dense"
              aria-label="Filter by priority"
            >
              <option value="all">All priorities</option>
              {(["critical", "high", "medium", "low"] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </Select>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={reset}>
                <FilterX size={12} />
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-meta text-ink-3">
          <span>
            {plural(filtered.length, "action")} · sorted by overdue first, then
            due date
          </span>
          <span>
            Completion requires review and approval by the named reviewer.
          </span>
        </div>

        <div className="overflow-x-auto border-t border-line">
          <table className="table-wrap">
            <thead>
              <tr>
                <th>Action</th>
                <th>Change</th>
                <th>Department</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Due</th>
                <th>Evidence</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ change, task }) => {
                const assigneeUser = users.find((u) => u.id === task.assigneeId);
                const department = departments.find(
                  (d) => d.id === task.departmentId,
                );
                const overdue = isOverdue(task);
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
                        {task.evidenceRequired && task.evidence.length === 0 && (
                          <Chip tone="warn">Evidence required</Chip>
                        )}
                        {task.status === "changes_requested" && (
                          <Chip tone="critical">Revision requested</Chip>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-body font-medium">
                        {task.title}
                      </div>
                      <div className="mt-0.5 truncate text-meta text-ink-3">
                        {descriptionOf(task)}
                      </div>
                    </td>
                    <td className="max-w-[230px]">
                      <Link
                        to={`/changes/${change.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="group block min-w-0"
                      >
                        <span className="id group-hover:text-accent-ink">
                          {change.code}
                        </span>
                        <span className="mt-0.5 block truncate text-dense text-ink-2 group-hover:text-accent-ink">
                          {change.title}
                        </span>
                      </Link>
                    </td>
                    <td>
                      <DeptTag department={department} />
                    </td>
                    <td>
                      <UserCell user={assigneeUser} />
                    </td>
                    <td>
                      <TaskStatusChip status={task.status} />
                    </td>
                    <td className="whitespace-nowrap">
                      {task.status === "approved" ? (
                        <span className="text-dense text-ink-3">
                          {formatDate(task.dueDate)}
                        </span>
                      ) : (
                        <DueCell date={task.dueDate} />
                      )}
                      {overdue && (
                        <div className="mt-0.5 text-meta font-medium text-blocked">
                          {dueLabel(task.dueDate)}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-dense",
                          task.evidence.length === 0
                            ? "text-ink-3"
                            : "text-ink-2",
                        )}
                      >
                        <Paperclip size={10} />
                        {task.evidence.length}
                        {task.evidenceRequired && task.evidence.length === 0 && (
                          <AlertTriangle size={10} className="text-risk" />
                        )}
                      </span>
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

        {filtered.length === 0 && (
          <EmptyState
            icon={<ListChecks size={15} />}
            title={
              view === "completed"
                ? "No approved actions yet"
                : "No actions match this view"
            }
            description={
              view === "overdue"
                ? "No actions are past due in this filter."
                : "Try clearing filters or switching views."
            }
            action={
              hasFilters ? (
                <Button size="sm" onClick={reset}>
                  Clear filters
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => navigate("/changes/EC-2418?tab=actions")}
                >
                  <Plus size={12} />
                  Create an action
                </Button>
              )
            }
          />
        )}
      </Panel>

      <div className="mt-3 flex items-center justify-between px-1 text-meta text-ink-3">
        <span className="flex items-center gap-1.5">
          <CheckCircle2 size={11} />
          Approved actions count toward readiness; submitted work does not.
        </span>
        <Link
          to="/readiness"
          className="flex items-center gap-1 font-medium text-ink-2 hover:text-accent-ink"
        >
          Readiness review <ArrowRight size={11} />
        </Link>
      </div>
    </div>
  );
}

function descriptionOf(task: ImplementationTask): string {
  const first = task.completionNotes?.trim();
  if (first) return first;
  return task.description;
}
