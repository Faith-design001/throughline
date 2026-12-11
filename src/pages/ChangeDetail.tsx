import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  ClipboardCheck,
  FileText,
  Flag,
  History,
  Info,
  Link2,
  ListChecks,
  MoreHorizontal,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stamp,
  ThumbsDown,
  ThumbsUp,
  Upload,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import {
  canManageWorkflow,
  canValidateImpact,
  useCurrentUser,
  useDemo,
  useReadiness,
} from "../lib/store";
import {
  CATEGORY_LABEL,
  CHANGE_CLASS_LABEL,
  IMPACT_LABEL,
  PRIORITY_LABEL,
  ROLE_LABEL,
  TASK_LABEL,
  type Approval,
  type Change,
  type Impact,
  type ImpactCategory,
  type ImpactStatus,
  type Priority,
  type TaskStatus,
} from "../lib/types";
import {
  cn,
  dueLabel,
  formatDate,
  formatDateFull,
  inDaysInput,
  isDueOverdue,
  plural,
  timeAgo,
  todayInput,
} from "../lib/utils";
import {
  ActivityFeed,
  ChangeStatusChip,
  DeptTag,
  DueCell,
  ImpactStatusChip,
  LifecycleRail,
  PageHeader,
  PriorityChip,
  ReadinessChip,
  ReadinessSummaryCard,
  SiteTags,
  SuggestedTag,
  TaskStatusChip,
  UserCell,
} from "../components/pieces";
import {
  Avatar,
  AvatarStack,
  Button,
  Callout,
  Checkbox,
  Chip,
  Drawer,
  EmptyState,
  Field,
  FileGlyph,
  Input,
  Modal,
  Panel,
  PanelHead,
  ProgressBar,
  Select,
  Textarea,
  UploadButton,
} from "../components/ui";

type TabKey =
  | "overview"
  | "design"
  | "impact"
  | "actions"
  | "evidence"
  | "approvals"
  | "history";

export function ChangeDetailPage({ code }: { code: string }) {
  const change = useDemo((s) => s.changes.find((c) => c.id === code));
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const org = useDemo((s) => s.org);
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const readiness = useReadiness(change);
  const submitDraft = useDemo((s) => s.submitDraft);
  const finalize = useDemo((s) => s.finalizeImpactAssessment);
  const requestRelease = useDemo((s) => s.requestRelease);
  const markImplemented = useDemo((s) => s.markImplemented);
  const closeChange = useDemo((s) => s.closeChange);

  const [impactModal, setImpactModal] = useState(false);
  const [decision, setDecision] = useState<{
    impact: Impact;
    action: "confirm" | "reject" | "needs_info";
  } | null>(null);
  const [actionFor, setActionFor] = useState<Impact | null>(null);
  const [changeDecision, setChangeDecision] = useState(false);

  const activeTab = (params.get("tab") as TabKey) || "overview";

  if (!change) {
    return (
      <div className="fade-up">
        <EmptyState
          title="Change not found"
          description="No change record with this identifier exists in the current organization."
          action={
            <Button onClick={() => navigate("/changes")}>
              Back to changes
            </Button>
          }
        />
      </div>
    );
  }

  const manager = canManageWorkflow(user);
  const pendingImpacts = change.impacts.filter((i) =>
    ["proposed", "under_review", "needs_info"].includes(i.status),
  );
  const openTasks = change.tasks.filter(
    (t) => t.status !== "approved" && t.status !== "cancelled",
  );
  const canValidate = (i: Impact) => canValidateImpact(user, i, change);

  const setTab = (tab: TabKey) => {
    const next = new URLSearchParams(params);
    next.set("tab", tab);
    setParams(next, { replace: true });
  };

  const primaryAction = (() => {
    if (change.status === "draft") {
      if (manager || change.initiatorId === user.id) {
        return (
          <Button
            variant="primary"
            onClick={() => submitDraft(change.id)}
          >
            <Send size={13} />
            Submit for assessment
          </Button>
        );
      }
    }
    if (["submitted", "impact_assessment", "impact_validation"].includes(change.status)) {
      if (pendingImpacts.length > 0) {
        return (
          <Button variant="primary" onClick={() => setTab("impact")}>
            <ClipboardCheck size={13} />
            Validate {pendingImpacts.length} impact
            {pendingImpacts.length === 1 ? "" : "s"}
          </Button>
        );
      }
      if (manager) {
        return (
          <Button variant="primary" onClick={() => finalize(change.id)}>
            <BadgeCheck size={13} />
            Finalize assessment
          </Button>
        );
      }
    }
    if (change.status === "awaiting_implementation") {
      return (
        <Button
          variant="primary"
          onClick={() => navigate(`/readiness/${change.id}`)}
        >
          <ShieldCheck size={13} />
          {readiness?.state === "blocked"
            ? "Review blockers"
            : "Review readiness"}
        </Button>
      );
    }
    if (["under_readiness", "awaiting_release"].includes(change.status)) {
      return (
        <Button
          variant="primary"
          onClick={() => navigate(`/readiness/${change.id}`)}
        >
          <ShieldCheck size={13} />
          Open readiness review
        </Button>
      );
    }
    if (["released", "implementing"].includes(change.status)) {
      if (manager) {
        return (
          <Button variant="primary" onClick={() => markImplemented(change.id)}>
            <FactoryIcon />
            Mark implemented
          </Button>
        );
      }
      return (
        <span className="chip bg-ready-soft text-ready">
          <span className="chip-dot bg-ready" /> Released
        </span>
      );
    }
    if (change.status === "implemented" && manager) {
      return (
        <Button variant="primary" onClick={() => closeChange(change.id)}>
          <CheckCircle2 size={13} />
          Close change
        </Button>
      );
    }
    return null;
  })();

  const nextStep = (() => {
    if (change.status === "closed")
      return {
        title: "Change closed",
        body: "History is preserved and read-only. No further coordination is required.",
        tone: "neutral" as const,
        to: undefined as string | undefined,
        label: undefined as string | undefined,
      };
    if (change.status === "rejected")
      return {
        title: "Change rejected",
        body: change.decisionNote ?? "Dependent actions were cancelled.",
        tone: "critical" as const,
        to: undefined,
        label: undefined,
      };
    if (pendingImpacts.length > 0 && ["submitted", "impact_assessment", "impact_validation"].includes(change.status))
      return {
        title: `${plural(pendingImpacts.length, "impact")} awaiting validation`,
        body: "Every recorded impact needs a validated disposition before implementation.",
        tone: "warn" as const,
        label: "Go to impact assessment",
        to: undefined,
      };
    if (readiness?.state === "blocked") {
      const gate = readiness.gates.find(
        (g) => !g.passed && !g.waivedBy && g.required,
      );
      return {
        title: gate?.label ?? "Mandatory condition unresolved",
        body: gate?.blockers[0]?.label ?? readiness.summary,
        tone: "critical" as const,
        label: "Open readiness review",
        to: `/readiness/${change.id}`,
      };
    }
    if (readiness?.state === "ready" && change.status !== "released") {
      return {
        title: "All gates clear",
        body: "A separate release authorization decision is still required.",
        tone: "good" as const,
        label: manager ? "Open release review" : undefined,
        to: `/readiness/${change.id}`,
      };
    }
    return {
      title: "No immediate blocker",
      body: "Continue tracking assigned actions and evidence.",
      tone: "neutral" as const,
      to: "/my-tasks",
      label: "My actions",
    };
  })();

  const disposition: {
    label: string;
    tone: "good" | "warn" | "critical" | "accent" | "neutral" | "info";
  } = (() => {
    switch (change.status) {
      case "rejected":
        return { label: "Rejected — no revision released", tone: "critical" };
      case "cancelled":
        return { label: "Cancelled — no revision released", tone: "neutral" };
      case "implemented":
        return { label: "Released and implemented", tone: "good" };
      case "closed":
        return { label: "Released, implemented, closed", tone: "good" };
      case "released":
        return { label: "Released — implementation open", tone: "good" };
      case "awaiting_release":
        return { label: "Proposed — release approval", tone: "warn" };
      case "under_readiness":
        return { label: "Proposed — readiness review", tone: "warn" };
      case "awaiting_implementation":
        return { label: "Accepted — implementation open", tone: "accent" };
      case "draft":
        return { label: "Draft — not submitted", tone: "neutral" };
      default:
        return { label: "Open — assessment in progress", tone: "info" };
    }
  })();

  const tabs: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: "overview", label: "Overview" },
    { key: "design", label: "Design" },
    { key: "impact", label: "Impact analysis", count: change.impacts.length },
    { key: "actions", label: "Actions", count: change.tasks.length },
    { key: "evidence", label: "Evidence", count: change.tasks.reduce((n, t) => n + t.evidence.length, 0) + change.documents.length },
    { key: "approvals", label: "Approvals", count: change.approvals.length },
    { key: "history", label: "History", count: change.events.length },
  ];

  return (
    <div className="fade-up">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/changes")}
          className="inline-flex items-center gap-1.5 text-dense text-ink-3 hover:text-ink"
        >
          <ArrowLeft size={12} />
          All engineering changes
        </button>
        <span className="hidden items-center gap-1.5 text-meta text-ink-3 sm:flex">
          <History size={11} />
          Updated {timeAgo(change.events[0]?.at ?? change.createdAt)}
        </span>
      </div>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="id text-dense font-medium text-ink">
                {change.code}
              </span>
              <ChangeStatusChip status={change.status} />
              {readiness && <ReadinessChip readiness={readiness} />}
              <PriorityChip priority={change.priority} />
              <Chip tone={change.changeClass === "major" ? "warn" : "neutral"}>
                {CHANGE_CLASS_LABEL[change.changeClass]} change
              </Chip>
              {change.status === "draft" && (
                <Chip tone="neutral">Not yet submitted</Chip>
              )}
            </div>
            <h1 className="mt-2 max-w-[760px] text-page font-semibold">{change.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-dense text-ink-3">
              <span>{change.product}</span>
              <span className="text-ink-3">·</span>
              <Link
                to={`/components/${change.componentCode}`}
                className="font-mono text-meta hover:text-accent-ink hover:underline"
              >
                {change.componentCode}
              </Link>
              <span>{change.component}</span>
              <span className="text-ink-3">·</span>
              <span>
                Rev {change.previousRevision || "—"} →{" "}
                <span className="font-semibold text-ink-2">
                  {change.proposedRevision || "—"}
                </span>
              </span>
              <span className="text-ink-3">·</span>
              <SiteTags sites={org.sites} siteIds={change.sites} />
            </div>
          </div>
          <div className="flex flex-none items-center gap-2">
            {change.status === "rejected" || change.status === "closed" ? null : (
              <>
                {manager &&
                  ["submitted", "impact_assessment", "impact_validation"].includes(
                    change.status,
                  ) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setChangeDecision(true)}
                    >
                      Review decision
                    </Button>
                  )}
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setTab("impact")}
                >
                  <ClipboardCheck size={13} />
                  Impact
                </Button>
                {primaryAction}
              </>
            )}
          </div>
        </div>
        <div className="border-t border-line bg-raised/40 px-5 py-4">
          <LifecycleRail change={change} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-dense text-ink-3">
            <span className="flex items-center gap-1.5">
              <UserRound size={12} />
              Owner{" "}
              <span className="font-medium text-ink-2">
                {users.find((u) => u.id === change.ownerId)?.name ?? "—"}
              </span>
              <span className="mx-1 h-3 w-px bg-line" />
              Initiated by{" "}
              <span className="text-ink-2">
                {users.find((u) => u.id === change.initiatorId)?.name ?? "—"}
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarDays size={12} />
              Effectivity {formatDate(change.targetDate)}
              {isDueOverdue(change.targetDate) &&
                !["closed", "implemented"].includes(change.status) && (
                  <span className="font-semibold text-blocked">· overdue</span>
                )}
            </span>
          </div>
        </div>
      </Panel>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_344px]">
        <div className="min-w-0">
          <div className="scroll-thin -mb-px flex overflow-x-auto border-b border-line">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                className="tab"
                data-active={activeTab === t.key}
                onClick={() => setTab(t.key)}
              >
                {t.label}
                {t.count != null && (
                  <span className="tab-count">{t.count}</span>
                )}
              </button>
            ))}
          </div>

          <div className="mt-4">
            {activeTab === "overview" && (
              <OverviewTab
                change={change}
                readiness={readiness}
                onAddImpact={() => setImpactModal(true)}
                onTab={setTab}
                onCreateAction={(impact) => setActionFor(impact)}
              />
            )}
            {activeTab === "design" && (
              <DesignTab change={change} />
            )}
            {activeTab === "impact" && (
              <ImpactTab
                change={change}
                manager={manager}
                canValidate={canValidate}
                onAdd={() => setImpactModal(true)}
                onDecision={(impact, action) => setDecision({ impact, action })}
                onCreateAction={(impact) => setActionFor(impact)}
                onFinalize={() => finalize(change.id)}
              />
            )}
            {activeTab === "actions" && (
              <ActionsTab
                change={change}
                manager={manager}
                onCreateAction={() => {
                  const first = change.impacts.find(
                    (i) => i.status === "confirmed" && i.requiresAction,
                  );
                  if (first) setActionFor(first);
                  else setImpactModal(true);
                }}
              />
            )}
            {activeTab === "evidence" && <EvidenceTab change={change} />}
            {activeTab === "approvals" && (
              <ApprovalsTab change={change} manager={manager} />
            )}
            {activeTab === "history" && (
              <Panel>
                <PanelHead
                  title="Change history"
                  caption="Append-only record of decisions, evidence, and status transitions."
                  action={
                    <span className="chip bg-sunken text-ink-2">
                      <History size={10} />
                      {plural(change.events.length, "event")}
                    </span>
                  }
                />
                <ActivityFeed events={change.events} />
              </Panel>
            )}
          </div>
        </div>

        <aside className="min-w-0">
          <div className="sticky top-[124px] space-y-4">
            {readiness && (
              <ReadinessSummaryCard readiness={readiness} change={change} />
            )}
            <Panel className="p-4">
              <div className="kicker mb-2">Next required step</div>
              <div className="text-body font-semibold leading-snug">
                {nextStep.title}
              </div>
              <p className="mt-1 text-dense leading-relaxed text-ink-3">
                {nextStep.body}
              </p>
              {nextStep.to ? (
                <Link
                  to={nextStep.to}
                  className="mt-2.5 inline-flex items-center gap-1 text-dense font-semibold text-ink hover:text-accent-ink"
                >
                  Open readiness review <ArrowRight size={11} />
                </Link>
              ) : nextStep.label ? (
                <button
                  type="button"
                  onClick={() => setTab("impact")}
                  className="mt-2.5 inline-flex items-center gap-1 text-dense font-semibold text-ink hover:text-accent-ink"
                >
                  {nextStep.label} <ArrowRight size={11} />
                </button>
              ) : null}
            </Panel>
            <Panel>
              <PanelHead title="Change record" />
              <dl className="px-4 py-2">
                <MiniRow label="Product">
                  <Link
                    to={`/components/${change.productCode}`}
                    className="hover:text-accent-ink hover:underline"
                  >
                    <span className="font-mono text-meta text-ink-3">
                      {change.productCode}
                    </span>{" "}
                    {change.product}
                  </Link>
                </MiniRow>
                <MiniRow label="Affected item">
                  <Link
                    to={`/components/${change.componentCode}`}
                    className="hover:text-accent-ink hover:underline"
                  >
                    <span className="font-mono text-meta text-ink-3">
                      {change.componentCode}
                    </span>{" "}
                    {change.component}
                  </Link>
                </MiniRow>
                <MiniRow label="Change type">
                  <span className="capitalize">{change.type}</span>
                </MiniRow>
                <MiniRow label="Change class">
                  {CHANGE_CLASS_LABEL[change.changeClass]}
                </MiniRow>
                <MiniRow label="Sites">
                  <SiteTags sites={org.sites} siteIds={change.sites} />
                </MiniRow>
                <MiniRow label="Submitted">
                  {change.submittedAt ? formatDate(change.submittedAt) : "Not submitted"}
                </MiniRow>
                <MiniRow label="Requested effectivity">
                  {formatDate(change.targetDate)}
                </MiniRow>
                <MiniRow label="Disposition">
                  <span
                    className={cn(
                      "font-medium",
                      disposition.tone === "critical" && "text-blocked",
                      disposition.tone === "warn" && "text-risk",
                      disposition.tone === "good" && "text-ready",
                      disposition.tone === "accent" && "text-accent-ink",
                    )}
                  >
                    {disposition.label}
                  </span>
                </MiniRow>
                {change.closedAt && (
                  <MiniRow label="Closed">{formatDate(change.closedAt)}</MiniRow>
                )}
                <MiniRow label="Documents">
                  {plural(change.documents.length, "file")}
                </MiniRow>
              </dl>
            </Panel>
            <div className="flex gap-2 px-1">
              <AvatarStack
                users={[
                  ...new Set([
                    change.ownerId,
                    change.initiatorId,
                    ...change.tasks.map((t) => t.assigneeId).filter(Boolean),
                  ]),
                ]
                  .map((id) => users.find((u) => u.id === id))
                  .filter((u): u is NonNullable<typeof u> => Boolean(u))
                  .slice(0, 5)}
                size={21}
              />
              <span className="text-meta leading-tight text-ink-3">
                People with a role in this change.
                <br />
                Owners, initiator, and assignees.
              </span>
            </div>
          </div>
        </aside>
      </div>

      <AddImpactModal
        open={impactModal}
        onClose={() => setImpactModal(false)}
        change={change}
      />
      <ImpactDecisionModal
        changeId={change.id}
        decision={decision}
        onClose={() => setDecision(null)}
      />
      <CreateActionModal
        change={change}
        impact={actionFor}
        onClose={() => setActionFor(null)}
      />
      <ChangeDecisionModal
        open={changeDecision}
        onClose={() => setChangeDecision(false)}
        change={change}
      />
    </div>
  );
}

function FactoryIcon() {
  return <CheckCircle2 size={13} />;
}

function MiniRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line/60 py-2 last:border-0">
      <dt className="flex-none text-meta text-ink-3">{label}</dt>
      <dd className="min-w-0 text-right text-dense leading-snug">{children}</dd>
    </div>
  );
}

function EffectRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line/60 py-1.5 last:border-0">
      <dt className="flex-none text-meta text-ink-3">{label}</dt>
      <dd className="min-w-0 text-right text-dense leading-snug">{value}</dd>
    </div>
  );
}

function BoardDecision({ approval }: { approval?: Approval }) {
  if (!approval) return <Chip>Not requested</Chip>;
  if (approval.status === "approved")
    return (
      <Chip tone="good" dot>
        Approved
      </Chip>
    );
  if (approval.status === "rejected")
    return (
      <Chip tone="critical" dot>
        Rejected
      </Chip>
    );
  return (
    <Chip tone="warn" dot>
      Pending
    </Chip>
  );
}

/* -------------------------------- overview -------------------------------- */

function OverviewTab({
  change,
  readiness,
  onAddImpact,
  onTab,
  onCreateAction,
}: {
  change: Change;
  readiness: ReturnType<typeof useReadiness>;
  onAddImpact: () => void;
  onTab: (t: TabKey) => void;
  onCreateAction: (impact: Impact) => void;
}) {
  const users = useDemo((s) => s.users);
  const tasksByStatus = change.tasks.reduce(
    (acc, t) => {
      acc[t.status] = (acc[t.status] ?? 0) + 1;
      return acc;
    },
    {} as Partial<Record<TaskStatus, number>>,
  );
  const activeTasks = change.tasks.filter((t) => t.status !== "cancelled");
  const approved = activeTasks.filter((t) => t.status === "approved").length;
  const categories = Array.from(
    new Set(change.impacts.map((i) => i.category)),
  );
  const criticalPath = activeTasks
    .filter((t) => t.status !== "approved")
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 3);

  return (
    <div className="space-y-4">
      <Panel className="p-5">
        <div className="kicker mb-2">Change summary</div>
        <p className="max-w-[720px] text-body leading-relaxed text-ink-2">
          {change.description}
        </p>
        <div className="mt-4 rounded-[6px] border border-line bg-raised px-3.5 py-3">
          <div className="text-meta font-semibold uppercase tracking-[0.1em] text-ink-3">
            Reason for change
          </div>
          <p className="mt-1 text-dense leading-relaxed text-ink-2">
            {change.reason}
          </p>
        </div>
      </Panel>

      <Panel>
        <PanelHead
          title="Impact summary"
          caption={`${change.impacts.filter((i) => i.status === "confirmed").length} confirmed · ${change.impacts.filter((i) => i.status === "rejected").length} rejected · ${change.impacts.filter((i) => ["proposed", "under_review", "needs_info"].includes(i.status)).length} awaiting validation`}
          action={
            <Button variant="ghost" size="sm" onClick={() => onTab("impact")}>
              Full assessment <ArrowRight size={11} />
            </Button>
          }
        />
        {categories.length === 0 ? (
          <div className="px-4 py-6">
            <Callout
              tone="warn"
              title="No impacts recorded yet"
              icon={<AlertTriangle size={13} />}
            >
              Record at least one impact and validate it before implementation.
            </Callout>
            <Button
              variant="primary"
              size="sm"
              className="mt-3"
              onClick={onAddImpact}
            >
              <Plus size={12} /> Add first impact
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
            {categories.map((cat, idx) => {
              const items = change.impacts.filter((i) => i.category === cat);
              const confirmed = items.filter((i) => i.status === "confirmed");
              const pending = items.filter((i) =>
                ["proposed", "under_review", "needs_info"].includes(i.status),
              );
              return (
                <div
                  key={cat}
                  className={cn(
                    "px-4 py-3.5",
                    idx < categories.length - 1 && "border-line sm:border-b",
                    idx % 2 === 0 && "sm:border-r",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-dense font-semibold">
                      <span className="font-mono text-micro tracking-wider text-ink-3">
                        {cat === "manufacturing"
                          ? "MFG"
                          : cat === "quality"
                            ? "QLT"
                            : cat === "materials"
                              ? "MAT"
                              : cat === "procurement"
                                ? "PRC"
                                : cat === "production"
                                  ? "PRD"
                                  : "SUP"}
                      </span>
                      {CATEGORY_LABEL[cat]}
                    </span>
                    <span className="flex items-center gap-1">
                      {pending.length > 0 && (
                        <Chip tone="warn">{pending.length} pending</Chip>
                      )}
                      <span className="font-mono text-meta text-ink-3">
                        {confirmed.length}/{items.length}
                      </span>
                    </span>
                  </div>
                  <ul className="mt-1.5 space-y-1">
                    {items.slice(0, 3).map((i) => (
                      <li
                        key={i.id}
                        className="flex items-start gap-1.5 text-dense leading-snug text-ink-2"
                      >
                        <span
                          className={cn(
                            "mt-[5px] size-[4px] flex-none rounded-full",
                            i.status === "confirmed"
                              ? "bg-ready"
                              : i.status === "rejected"
                                ? "bg-line-strong"
                                : "bg-risk",
                          )}
                        />
                        <span
                          className={cn(
                            i.status === "rejected" && "text-ink-3 line-through",
                          )}
                        >
                          {i.itemName}
                        </span>
                      </li>
                    ))}
                    {items.length > 3 && (
                      <li className="pl-[10px] text-meta text-ink-3">
                        +{items.length - 3} more
                      </li>
                    )}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHead
          title="Implementation progress"
          caption={`${approved} of ${activeTasks.length} actions approved`}
          action={
            <Button variant="ghost" size="sm" onClick={() => onTab("actions")}>
              Actions <ArrowRight size={11} />
            </Button>
          }
        />
        <div className="px-4 pt-4">
          <div className="flex h-[6px] w-full gap-[2px] overflow-hidden rounded-full">
            {(["approved", "submitted", "in_progress", "blocked", "not_started", "changes_requested"] as TaskStatus[]).map(
              (s) =>
                (tasksByStatus[s] ?? 0) > 0 ? (
                  <span
                    key={s}
                    className={cn(
                      s === "approved" && "bg-ready",
                      s === "submitted" && "bg-info",
                      s === "in_progress" && "bg-accent",
                      s === "blocked" && "bg-blocked",
                      s === "not_started" && "bg-line-strong",
                      s === "changes_requested" && "bg-risk",
                    )}
                    style={{
                      width: `${((tasksByStatus[s] ?? 0) / Math.max(1, activeTasks.length)) * 100}%`,
                    }}
                    title={`${TASK_LABEL[s]}: ${tasksByStatus[s]}`}
                  />
                ) : null,
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 pb-3">
            {(["approved", "submitted", "in_progress", "blocked", "not_started", "changes_requested", "cancelled"] as TaskStatus[])
              .filter((s) => (tasksByStatus[s] ?? 0) > 0)
              .map((s) => (
                <span
                  key={s}
                  className="flex items-center gap-1.5 text-meta text-ink-3"
                >
                  <span
                    className={cn(
                      "size-[5px] rounded-full",
                      s === "approved" && "bg-ready",
                      s === "submitted" && "bg-info",
                      s === "in_progress" && "bg-accent",
                      s === "blocked" && "bg-blocked",
                      s === "not_started" && "bg-line-strong",
                      s === "changes_requested" && "bg-risk",
                      s === "cancelled" && "bg-line",
                    )}
                  />
                  {TASK_LABEL[s]} {tasksByStatus[s]}
                </span>
              ))}
          </div>
        </div>
        {criticalPath.length > 0 ? (
          <div className="border-t border-line">
            <div className="px-4 py-2 text-meta font-semibold uppercase tracking-[0.1em] text-ink-3">
              Nearest deadlines
            </div>
            {criticalPath.map((t) => (
              <Link
                key={t.id}
                to={`/tasks/${t.id}`}
                className="flex items-center gap-2.5 border-t border-line/60 px-4 py-2.5 hover:bg-raised"
              >
                <span
                  className={cn(
                    "size-[5px] flex-none rounded-full",
                    isDueOverdue(t.dueDate) ? "bg-blocked" : "bg-line-strong",
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-dense font-medium">
                    {t.title}
                  </span>
                  <span className="block text-meta text-ink-3">
                    {users.find((u) => u.id === t.assigneeId)?.name ??
                      "Unassigned"}{" "}
                    · {TASK_LABEL[t.status]}
                  </span>
                </span>
                <span
                  className={cn(
                    "flex-none text-meta",
                    isDueOverdue(t.dueDate)
                      ? "font-semibold text-blocked"
                      : "text-ink-2",
                  )}
                >
                  {dueLabel(t.dueDate)}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="border-t border-line px-4 py-3 text-dense text-ink-3">
            No open actions. Readiness still depends on evidence and sign-off.
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHead
          title="Documents"
          caption={`${change.documents.length} files referenced by this change`}
          action={
            <Button variant="ghost" size="sm" onClick={() => onTab("evidence")}>
              All evidence <ArrowRight size={11} />
            </Button>
          }
        />
        {change.documents.length === 0 ? (
          <div className="px-4 py-5 text-dense text-ink-3">
            No supporting documents attached.
          </div>
        ) : (
          <div className="divide-y divide-line/70">
            {change.documents.slice(0, 3).map((d) => {
              const uploader = users.find((u) => u.id === d.uploadedById);
              return (
                <div key={d.id} className="flex items-center gap-2.5 px-4 py-2.5">
                  <FileGlyph kind={d.kind} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-dense font-medium">
                      {d.name}
                      {d.revision && (
                        <span className="ml-1.5 font-mono text-micro text-ink-3">
                          rev {d.revision}
                        </span>
                      )}
                    </div>
                    <div className="text-meta text-ink-3">
                      {uploader?.name ?? "—"} · {formatDate(d.uploadedAt)} ·{" "}
                      {d.sizeLabel}
                    </div>
                  </div>
                  <ArrowUpRight size={13} className="text-ink-3" />
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}

/* --------------------------------- design --------------------------------- */

function parseThickness(change: Change) {
  const match = `${change.title} ${change.description}`.match(
    /(\d+(?:\.\d+)?)\s*mm\s*(?:to|→|-)\s*(\d+(?:\.\d+)?)\s*mm/i,
  );
  if (!match) return null;
  return { from: Number(match[1]), to: Number(match[2]) };
}

function DesignTab({ change }: { change: Change }) {
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const org = useDemo((s) => s.org);
  const delta = parseThickness(change);
  const prev = change.previousRevision;
  const prop = change.proposedRevision;
  const revisionLabel = (revision: string) =>
    revision ? `Rev ${revision}` : "Unrevisioned";
  const drawings = change.documents.filter(
    (d) => d.kind === "drawing" || d.revision,
  );
  const affected = departments
    .map((department) => ({
      department,
      impacts: change.impacts.filter((i) => i.departmentId === department.id),
    }))
    .filter((row) => row.impacts.length > 0);
  const sites = org.sites.filter((s) => change.sites.includes(s.id));
  const confirmed = change.impacts.filter((i) => i.status === "confirmed").length;
  const pending = change.impacts.filter((i) =>
    ["proposed", "under_review", "needs_info"].includes(i.status),
  ).length;

  return (
    <div className="space-y-4">
      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
          <div className="min-w-0">
            <div className="kicker mb-1.5">Design revision comparison</div>
            <h2 className="flex flex-wrap items-center gap-1.5 text-title font-semibold">
              {change.component}
              <span className="text-ink-3">·</span>
              {revisionLabel(prev)}
              <ArrowRight size={13} className="text-ink-3" />
              {revisionLabel(prop)}
            </h2>
            <p className="mt-1.5 max-w-[720px] text-dense leading-relaxed text-ink-3">
              A record-level comparison of the affected configuration. Throughline
              tracks the change and its consequences; detailed CAD geometry remains
              in the PLM system of record.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone="neutral">{change.componentCode}</Chip>
            {delta ? (
              <Chip tone="info">
                Section {delta.from} → {delta.to} mm
              </Chip>
            ) : (
              <Chip tone="neutral">{change.type}</Chip>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 divide-y divide-line border-t border-line md:grid-cols-2 md:divide-x md:divide-y-0">
          <RevisionPlate
            side="previous"
            revision={prev}
            component={change.componentCode}
            componentName={change.component}
            thickness={delta?.from}
          />
          <RevisionPlate
            side="proposed"
            revision={prop}
            component={change.componentCode}
            componentName={change.component}
            thickness={delta?.to}
          />
        </div>
        <div className="border-t border-line bg-raised/50 px-5 py-4">
          <div className="kicker mb-1.5">Recorded change</div>
          <p className="max-w-[820px] text-body leading-relaxed text-ink-2">
            {change.description}
          </p>
          <p className="mt-2 max-w-[820px] text-dense leading-relaxed text-ink-3">
            <span className="font-medium text-ink-2">Reason:</span> {change.reason}
          </p>
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel className="overflow-hidden">
          <PanelHead
            title="Revision delta"
            caption="Fields captured on this change record. The previous revision is preserved, not overwritten."
          />
          <div className="overflow-x-auto">
            <table className="table-wrap">
              <thead>
                <tr>
                  <th>Attribute</th>
                  <th>{revisionLabel(prev)}</th>
                  <th>{revisionLabel(prop)}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="text-ink-3">Component</td>
                  <td>{change.component}</td>
                  <td>
                    {change.component}{" "}
                    <span className="text-ink-3">(identity unchanged)</span>
                  </td>
                </tr>
                <tr>
                  <td className="text-ink-3">Configuration</td>
                  <td>Released baseline</td>
                  <td className="font-semibold text-accent-ink">
                    Proposed for approval
                  </td>
                </tr>
                <tr>
                  <td className="text-ink-3">Section / characteristic</td>
                  <td>{delta ? `${delta.from} mm` : "As recorded"}</td>
                  <td>{delta ? `${delta.to} mm` : "As recorded"}</td>
                </tr>
                <tr>
                  <td className="text-ink-3">Product</td>
                  <td colSpan={2}>
                    {change.product}{" "}
                    <span className="font-mono text-meta text-ink-3">
                      {change.productCode}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="text-ink-3">Change type</td>
                  <td colSpan={2} className="capitalize">
                    {change.type}
                  </td>
                </tr>
                <tr>
                  <td className="text-ink-3">Sites</td>
                  <td colSpan={2}>
                    {sites.map((s) => s.code).join(" · ") || "—"}
                  </td>
                </tr>
                <tr>
                  <td className="text-ink-3">Validation</td>
                  <td colSpan={2}>
                    {confirmed} confirmed · {pending} awaiting validation
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <PanelHead
              title="Configuration effect"
              caption="Released baseline and the proposed revision on this change record."
            />
            <div className="px-4 py-3 text-dense">
              <Link
                to={`/components/${change.productCode}`}
                className="block rounded-[4px] border border-line bg-raised px-3 py-2 hover:border-line-strong"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">{change.product}</span>
                  <span className="font-mono text-meta text-ink-3">
                    {change.productCode}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-meta text-ink-3">
                  <Link2 size={10} /> Parent assembly
                </div>
              </Link>
              <div className="ml-3 border-l border-line pl-3 pt-1.5">
                <Link
                  to={`/components/${change.componentCode}`}
                  className="block rounded-[4px] border border-line bg-surface px-3 py-2 hover:border-line-strong"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{change.component}</span>
                    <span className="font-mono text-meta text-ink-3">
                      {change.componentCode}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-meta text-ink-3">
                    <ArrowRight size={10} /> {revisionLabel(prev)} to{" "}
                    {revisionLabel(prop)}
                  </div>
                </Link>
              </div>
              <dl className="mt-4 border-t border-line pt-2">
                <EffectRow label="Released baseline" value={revisionLabel(prev)} />
                <EffectRow
                  label="Proposed revision"
                  value={
                    <span className="font-semibold text-accent-ink">
                      {revisionLabel(prop)}
                    </span>
                  }
                />
                <EffectRow
                  label="Change class"
                  value={`${CHANGE_CLASS_LABEL[change.changeClass]} change`}
                />
                <EffectRow
                  label="Requested effectivity"
                  value={formatDate(change.targetDate)}
                />
                <EffectRow
                  label="Disposition"
                  value={
                    change.status === "rejected" || change.status === "cancelled"
                      ? "Not released"
                      : ["released", "implemented", "closed"].includes(change.status)
                        ? "Released"
                        : "Proposed"
                  }
                />
              </dl>
            </div>
          </Panel>

          <Panel>
            <PanelHead
              title="Affected departments"
              caption="Derived from recorded impacts."
            />
            {affected.length === 0 ? (
              <div className="px-4 py-4 text-dense leading-relaxed text-ink-3">
                No impacts recorded.
              </div>
            ) : (
              <div className="divide-y divide-line/70">
                {affected.map(({ department, impacts }) => (
                  <div
                    key={department.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <span className="text-dense">{department.name}</span>
                    <span className="font-mono text-meta text-ink-3">
                      {impacts.length}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>

      <Panel>
        <PanelHead
          title="Drawing references"
          caption="Files and records attached to the change. Geometry itself stays in PLM/CAD."
        />
        {drawings.length === 0 ? (
          <div className="px-4 py-5 text-dense text-ink-3">
            No drawing or revision-marked document is attached to this change.
          </div>
        ) : (
          <div className="divide-y divide-line/70">
            {drawings.map((d) => {
              const uploader = users.find((u) => u.id === d.uploadedById);
              return (
                <div key={d.id} className="flex items-center gap-3 px-4 py-2.5">
                  <FileGlyph kind={d.kind} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-dense font-medium">
                      {d.name}
                    </div>
                    <div className="text-meta text-ink-3">
                      {uploader?.name ?? "Unknown"} · {formatDate(d.uploadedAt)} ·{" "}
                      {d.sizeLabel}
                    </div>
                  </div>
                  {d.revision && <Chip tone="neutral">rev {d.revision}</Chip>}
                </div>
              );
            })}
          </div>
        )}
        <div className="border-t border-line bg-raised px-4 py-2 text-meta leading-relaxed text-ink-3">
          Throughline records the change and its consequences; it does not replace the
          engineering document or CAD system of record.
        </div>
      </Panel>
    </div>
  );
}

function RevisionPlate({
  side,
  revision,
  component,
  componentName,
  thickness,
}: {
  side: "previous" | "proposed";
  revision: string;
  component: string;
  componentName: string;
  thickness?: number;
}) {
  const proposed = side === "proposed";
  const thicknessPx = thickness
    ? Math.max(9, Math.min(24, thickness * 2.6))
    : 12;
  const holeY = 120 + thicknessPx / 2;

  return (
    <div className={cn("px-5 py-4", proposed && "bg-accent-soft/25")}>
      <div className="flex items-center justify-between gap-3">
        <span className="kicker">
          {proposed ? "Proposed configuration" : "Previous configuration"}
        </span>
        <span
          className={cn(
            "rounded border px-1.5 py-0.5 font-mono text-micro",
            proposed
              ? "border-accent/40 bg-accent-soft text-accent-ink"
              : "border-line bg-raised text-ink-2",
          )}
        >
          Rev {revision || "—"}
        </span>
      </div>
      <svg
        viewBox="0 0 340 188"
        className="mt-2 h-[188px] w-full"
        role="img"
        aria-label={`${proposed ? "Proposed" : "Previous"} revision ${revision} of ${component}`}
      >
        <defs>
          <pattern
            id={`grid-${side}`}
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M20 0H0V20"
              fill="none"
              stroke="#1f1f2a"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>
        <rect width="340" height="188" fill={`url(#grid-${side})`} />
        <g
          stroke={proposed ? "#8B7BFF" : "#7A788E"}
          strokeWidth="1.4"
          fill={proposed ? "#1D1842" : "#1A1A24"}
        >
          <path
            d={`M70 42 H${70 + thicknessPx} V120 H262 V${120 + thicknessPx} H70 Z`}
          />
          <circle cx="222" cy={holeY} r="7" fill="#0B0B10" />
          <circle
            cx={70 + thicknessPx / 2}
            cy="72"
            r="4.5"
            fill="#0B0B10"
          />
        </g>
        <g
          stroke={proposed ? "#8B7BFF" : "#7A788E"}
          strokeWidth="0.9"
        >
          <line x1="286" y1="120" x2="286" y2={120 + thicknessPx} />
          <line x1="282" y1="120" x2="290" y2="120" />
          <line
            x1="282"
            y1={120 + thicknessPx}
            x2="290"
            y2={120 + thicknessPx}
          />
        </g>
        <text
          x="296"
          y={120 + thicknessPx / 2 + 3}
          fontSize="10"
          fontFamily="ui-monospace, monospace"
          fill={proposed ? "#B9ACFF" : "#A5A3B8"}
        >
          {thickness ? `t=${thickness} mm` : "section"}
        </text>
        <text
          x="70"
          y="170"
          fontSize="10"
          fontFamily="ui-monospace, monospace"
          fill="#A5A3B8"
        >
          {component}
        </text>
        <text
          x="262"
          y="170"
          textAnchor="end"
          fontSize="10"
          fontFamily="ui-monospace, monospace"
          fill="#A5A3B8"
        >
          {componentName}
        </text>
        <line
          x1="70"
          y1="158"
          x2="262"
          y2="158"
          stroke="#2D2D3A"
          strokeWidth="0.7"
        />
      </svg>
      <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-2 text-meta">
        <span className="text-ink-3">
          {proposed ? "Revision under review" : "Released baseline"}
        </span>
        <span
          className={cn(
            "font-mono",
            proposed ? "text-accent-ink" : "text-ink-2",
          )}
        >
          {thickness ? `${thickness} mm` : "See change record"}
        </span>
      </div>
    </div>
  );
}

/* --------------------------------- impact --------------------------------- */

function ImpactTab({
  change,
  manager,
  canValidate,
  onAdd,
  onDecision,
  onCreateAction,
  onFinalize,
}: {
  change: Change;
  manager: boolean;
  canValidate: (i: Impact) => boolean;
  onAdd: () => void;
  onDecision: (impact: Impact, action: "confirm" | "reject" | "needs_info") => void;
  onCreateAction: (impact: Impact) => void;
  onFinalize: () => void;
}) {
  const users = useDemo((s) => s.users);
  const tasks = change.tasks;
  const pending = change.impacts.filter((i) =>
    ["proposed", "under_review", "needs_info"].includes(i.status),
  );
  const grouped = Array.from(new Set(change.impacts.map((i) => i.category)));

  return (
    <div className="space-y-4">
      <Panel className="px-4 py-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-body font-semibold">Impact assessment</span>
              <Chip tone={pending.length > 0 ? "warn" : "good"} dot>
                {pending.length > 0
                  ? `${pending.length} awaiting validation`
                  : "All impacts resolved"}
              </Chip>
            </div>
            <p className="mt-1 max-w-[560px] text-dense leading-relaxed text-ink-3">
              Potential impacts remain explicitly labeled. Confirming an impact
              makes it eligible for implementation actions; rejecting it requires
              a recorded rationale.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="default" onClick={onAdd}>
              <Plus size={12} />
              Add impact
            </Button>
            {manager &&
              ["submitted", "impact_assessment", "impact_validation"].includes(
                change.status,
              ) && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={onFinalize}
                  disabled={pending.length > 0 || change.impacts.length === 0}
                  title={
                    pending.length > 0
                      ? "Every impact must be confirmed or rejected first."
                      : "Carry confirmed impacts into implementation"
                  }
                >
                  <BadgeCheck size={12} />
                  Finalize assessment
                </Button>
              )}
          </div>
        </div>
      </Panel>

      {pending.length > 0 && (
        <Callout
          tone="warn"
          title="Impacts awaiting decision"
          icon={<AlertTriangle size={13} />}
        >
          {pending.length} impact{pending.length === 1 ? "" : "s"} still require a
          decision. Readiness stays blocked until each is confirmed, rejected
          with rationale, or with information requested.
        </Callout>
      )}

      {change.impacts.length === 0 && (
        <Panel>
          <EmptyState
            icon={<ClipboardCheck size={15} />}
            title="No impact assessment recorded"
            description="Record affected documents, processes, materials, suppliers, and sites."
            action={
              <Button variant="primary" size="sm" onClick={onAdd}>
                <Plus size={12} /> Record an impact
              </Button>
            }
          />
        </Panel>
      )}

      {grouped.map((cat) => {
        const items = change.impacts.filter((i) => i.category === cat);
        const confirmed = items.filter((i) => i.status === "confirmed").length;
        const rejected = items.filter((i) => i.status === "rejected").length;
        return (
          <section key={cat}>
            <div className="mb-2 flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-micro tracking-wider text-ink-3">
                  {cat === "manufacturing"
                    ? "MFG"
                    : cat === "quality"
                      ? "QLT"
                      : cat === "materials"
                        ? "MAT"
                        : cat === "procurement"
                          ? "PRC"
                          : cat === "production"
                            ? "PRD"
                            : "SUP"}
                </span>
                <h2 className="text-dense font-semibold">{CATEGORY_LABEL[cat]}</h2>
                <span className="text-meta text-ink-3">
                  {confirmed} confirmed
                  {rejected > 0 && ` · ${rejected} rejected`}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              {items.map((i) => {
                const reviewer = users.find((u) => u.id === i.reviewerId);
                const linked = tasks.filter((t) => t.impactId === i.id);
                const editable = canValidate(i) && !["closed", "rejected"].includes(change.status);
                return (
                  <Panel key={i.id} className="overflow-hidden">
                    <div className="flex items-start gap-3 px-4 py-3.5">
                      <span
                        className={cn(
                          "mt-[1px] flex h-8 w-8 flex-none items-center justify-center rounded-[6px] border font-mono text-micro",
                          i.status === "confirmed" &&
                            "border-ready-line bg-ready-soft text-ready",
                          i.status === "rejected" &&
                            "border-line bg-raised text-ink-3",
                          ["proposed", "under_review", "needs_info"].includes(
                            i.status,
                          ) && "border-risk-line bg-risk-soft text-risk",
                        )}
                      >
                        {i.category === "manufacturing"
                          ? "MFG"
                          : i.category === "quality"
                            ? "QLT"
                            : i.category === "materials"
                              ? "MAT"
                              : i.category === "procurement"
                                ? "PRC"
                                : i.category === "production"
                                  ? "PRD"
                                  : "SUP"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-body font-semibold">
                            {i.itemName}
                          </span>
                          <ImpactStatusChip status={i.status} />
                          {i.origin === "suggested" && (
                            <SuggestedTag confidence={i.confidence} />
                          )}
                          {i.requiresAction ? (
                            <span className="text-meta text-ink-3">
                              action required
                            </span>
                          ) : (
                            <span className="text-meta text-ink-3">
                              review only
                            </span>
                          )}
                        </div>
                        <p className="mt-1 max-w-[700px] text-dense leading-relaxed text-ink-2">
                          {i.description}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-3">
                          <span className="flex items-center gap-1">
                            <Link2 size={10} />
                            {i.source}
                          </span>
                          <DeptTag
                            department={
                              useDemo.getState().departments.find(
                                (d) => d.id === i.departmentId,
                              )
                            }
                          />
                          {reviewer && (
                            <span className="flex items-center gap-1">
                              <Avatar user={reviewer} size={20} />
                              {reviewer.name}
                            </span>
                          )}
                          {linked.length > 0 && (
                            <span className="flex items-center gap-1 text-ink-2">
                              <ListChecks size={10} />
                              {plural(linked.length, "action")}
                            </span>
                          )}
                        </div>
                        {i.rationale && (
                          <div className="mt-2 rounded-[4px] border border-line bg-raised px-2.5 py-1.5 text-meta leading-relaxed text-ink-2">
                            <span className="font-medium">Rationale · </span>
                            {i.rationale}
                          </div>
                        )}
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          {editable &&
                            ["proposed", "under_review", "needs_info"].includes(
                              i.status,
                            ) && (
                              <>
                                <Button
                                  size="sm"
                                  variant="default"
                                  onClick={() => onDecision(i, "confirm")}
                                >
                                  <ThumbsUp size={11} />
                                  Confirm impact
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => onDecision(i, "reject")}
                                >
                                  <ThumbsDown size={11} />
                                  Reject
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => onDecision(i, "needs_info")}
                                >
                                  <RotateCcw size={11} />
                                  Request information
                                </Button>
                              </>
                            )}
                          {i.status === "confirmed" &&
                            i.requiresAction &&
                            linked.length === 0 &&
                            manager && (
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => onCreateAction(i)}
                              >
                                <Plus size={11} />
                                Create action
                              </Button>
                            )}
                          {i.status === "confirmed" &&
                            i.requiresAction &&
                            linked.length > 0 && (
                              <span className="flex items-center gap-1 text-meta font-medium text-ready">
                                <CheckCircle2 size={11} />
                                Covered by {plural(linked.length, "action")}
                              </span>
                            )}
                          {i.status === "rejected" && (
                            <span className="flex items-center gap-1 text-meta text-ink-3">
                              <XCircle size={11} />
                              Excluded from readiness
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Panel>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* --------------------------------- actions -------------------------------- */

function ActionsTab({
  change,
  manager,
  onCreateAction,
}: {
  change: Change;
  manager: boolean;
  onCreateAction: () => void;
}) {
  const navigate = useNavigate();
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const uncovered = change.impacts.filter(
    (i) =>
      i.status === "confirmed" &&
      i.requiresAction &&
      !change.tasks.some((t) => t.impactId === i.id),
  );
  const active = change.tasks.filter((t) => t.status !== "cancelled");
  const approved = active.filter((t) => t.status === "approved").length;

  return (
    <div className="space-y-4">
      {uncovered.length > 0 && (
        <Callout
          tone="critical"
          title={`${plural(uncovered.length, "confirmed impact")} without an action`}
          icon={<AlertTriangle size={13} />}
        >
          Readiness is blocked until every confirmed impact that requires action
          has at least one owned action.
          {manager && (
            <button
              type="button"
              className="ml-1 font-semibold underline"
              onClick={onCreateAction}
            >
              Create the next action
            </button>
          )}
        </Callout>
      )}
      <Panel>
        <PanelHead
          title="Implementation actions"
          caption={`${approved} of ${active.length} approved · completion and approval are separate steps`}
          action={
            manager ? (
              <Button size="sm" variant="primary" onClick={onCreateAction}>
                <Plus size={12} />
                Create action
              </Button>
            ) : (
              <span className="text-meta text-ink-3">
                Change manager assigns actions
              </span>
            )
          }
        />
        {change.tasks.length === 0 ? (
          <EmptyState
            icon={<ListChecks size={15} />}
            title="No implementation actions yet"
            description="Confirmed impacts that require work become owned actions with deadlines, evidence, and a reviewer."
            action={
              manager ? (
                <Button variant="primary" size="sm" onClick={onCreateAction}>
                  <Plus size={12} /> Create action
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-wrap">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Department</th>
                  <th>Owner</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th>Evidence</th>
                  <th className="w-6" />
                </tr>
              </thead>
              <tbody>
                {change.tasks.map((t) => {
                  const owner = users.find((u) => u.id === t.assigneeId);
                  const dept = departments.find((d) => d.id === t.departmentId);
                  return (
                    <tr
                      key={t.id}
                      data-clickable="true"
                      onClick={() => navigate(`/tasks/${t.id}`)}
                    >
                      <td className="max-w-[300px]">
                        <div className="flex items-center gap-2">
                          <span className="id text-meta">{t.id}</span>
                          <PriorityChip priority={t.priority} />
                        </div>
                        <div className="mt-0.5 truncate text-dense font-medium">
                          {t.title}
                        </div>
                        <div className="mt-0.5 truncate text-meta text-ink-3">
                          from {change.impacts.find((i) => i.id === t.impactId)?.itemName ?? "impact"}
                        </div>
                      </td>
                      <td>
                        <DeptTag department={dept} />
                      </td>
                      <td>
                        <UserCell user={owner} meta={owner ? ROLE_LABEL[owner.role] : undefined} />
                      </td>
                      <td>
                        <DueCell
                          date={t.dueDate}
                          done={t.status === "approved"}
                        />
                        {isDueOverdue(t.dueDate) && t.status !== "approved" && (
                          <div className="text-micro text-blocked">
                            {dueLabel(t.dueDate)}
                          </div>
                        )}
                      </td>
                      <td>
                        <TaskStatusChip status={t.status} />
                      </td>
                      <td>
                        {t.evidence.length > 0 ? (
                          <span className="flex items-center gap-1 text-meta text-ink-2">
                            <Paperclip size={10} />
                            {t.evidence.length}
                          </span>
                        ) : t.evidenceRequired ? (
                          <span className="text-meta text-blocked">
                            required
                          </span>
                        ) : (
                          <span className="text-meta text-ink-3">
                            not required
                          </span>
                        )}
                      </td>
                      <td className="text-ink-3">
                        <ChevronRight size={13} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      {change.status !== "closed" && (
        <div className="flex flex-wrap items-center gap-2 px-1 text-meta text-ink-3">
          <Info size={11} />
          Actions cannot be submitted without required evidence.
          <Link to="/tasks" className="ml-auto font-medium text-ink-2 hover:text-accent-ink">
            Open actions <ArrowRight size={10} />
          </Link>
        </div>
      )}
    </div>
  );
}

/* -------------------------------- evidence -------------------------------- */

function EvidenceTab({ change }: { change: Change }) {
  const users = useDemo((s) => s.users);
  const addDocument = useDemo((s) => s.addDocument);
  const navigate = useNavigate();
  const active = change.tasks.filter((t) => t.status !== "cancelled");

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHead
          title="Change documents"
          caption="References and attachments tied to this change record."
          action={
            <UploadButton
              label="Upload document"
              size="sm"
              onPick={(f) =>
                addDocument(change.id, {
                  name: f.name,
                  kind: f.name.toLowerCase().endsWith(".pdf") ? "note" : "other",
                  sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
                })
              }
            />
          }
        />
        {change.documents.length === 0 ? (
          <EmptyState
            icon={<FileText size={15} />}
            title="No documents attached"
            description="Attach the change request, revised drawing, or supporting analysis."
          />
        ) : (
          <div className="divide-y divide-line/70">
            {change.documents.map((d) => {
              const uploader = users.find((u) => u.id === d.uploadedById);
              return (
                <div key={d.id} className="flex items-center gap-3 px-4 py-3">
                  <FileGlyph kind={d.kind} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-dense font-medium">
                        {d.name}
                      </span>
                      {d.revision && (
                        <span className="rounded border border-line bg-raised px-1 py-0.5 font-mono text-micro text-ink-2">
                          rev {d.revision}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-meta text-ink-3">
                      {d.kind} · {uploader?.name} · {formatDate(d.uploadedAt)}{" "}
                      · {d.sizeLabel}
                    </div>
                  </div>
                  {d.externalRef ? (
                    <span className="text-meta text-ink-3">
                      {d.externalRef}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-meta text-ink-3">
                      Stored in Throughline
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <div className="border-t border-line bg-raised px-4 py-2 text-meta text-ink-3">
          Throughline stores references and evidence. Engineering drawings remain
          governed by the PLM system of record.
        </div>
      </Panel>

      <Panel>
        <PanelHead
          title="Action evidence"
          caption="Proof attached to each implementation action."
        />
        {active.length === 0 ? (
          <div className="px-4 py-6 text-dense text-ink-3">
            No actions yet.
          </div>
        ) : (
          <div className="divide-y divide-line/70">
            {active.map((t) => (
              <div key={t.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <Link
                    to={`/tasks/${t.id}`}
                    className="min-w-0 text-dense font-medium hover:text-accent-ink"
                  >
                    {t.title}
                  </Link>
                  {t.evidenceRequired && t.evidence.length === 0 ? (
                    <Chip tone="critical">Missing</Chip>
                  ) : t.evidence.length > 0 ? (
                    <Chip tone="good">
                      {t.evidence.length} file{t.evidence.length === 1 ? "" : "s"}
                    </Chip>
                  ) : (
                    <Chip>Not required</Chip>
                  )}
                </div>
                {t.evidence.length > 0 && (
                  <div className="mt-1.5 space-y-1 pl-0">
                    {t.evidence.map((e) => {
                      const uploader = users.find((u) => u.id === e.uploadedById);
                      return (
                        <div
                          key={e.id}
                          className="flex items-center gap-2 text-meta text-ink-3"
                        >
                          <Paperclip size={10} />
                          <span className="text-ink-2">{e.name}</span>
                          {e.revision && (
                            <span className="font-mono text-micro">
                              rev {e.revision}
                            </span>
                          )}
                          <span>· {uploader?.name}</span>
                          <span>· {formatDate(e.uploadedAt)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
        <div className="border-t border-line px-4 py-2.5">
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1 text-meta font-medium text-ink-2 hover:text-accent-ink"
          >
            Open actions <ArrowRight size={10} />
          </Link>
        </div>
      </Panel>
    </div>
  );
}

/* -------------------------------- approvals ------------------------------- */

function ApprovalsTab({
  change,
  manager,
}: {
  change: Change;
  manager: boolean;
}) {
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const requestSignoff = useDemo((s) => s.requestSignoff);
  const requestRelease = useDemo((s) => s.requestRelease);
  const navigate = useNavigate();
  const readiness = useReadiness(change);

  const affected = Array.from(
    new Set([
      ...change.impacts
        .filter((i) => i.status === "confirmed")
        .map((i) => i.departmentId),
      ...change.tasks
        .filter((t) => t.status !== "cancelled")
        .map((t) => t.departmentId),
    ]),
  );

  return (
    <div className="space-y-4">
      <Panel className="overflow-hidden">
        <PanelHead
          title="Change control board"
          caption={`${CHANGE_CLASS_LABEL[change.changeClass]} change · ${plural(affected.length, "affected department")} · release authority required`}
          action={
            <Chip tone={change.changeClass === "major" ? "warn" : "neutral"}>
              {CHANGE_CLASS_LABEL[change.changeClass]}
            </Chip>
          }
        />
        <div className="overflow-x-auto">
          <table className="table-wrap">
            <thead>
              <tr>
                <th>Approver</th>
                <th>Basis</th>
                <th>Decision</th>
                <th className="w-[104px]">Date</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const validation = change.approvals.find(
                  (a) => a.type === "impact_validation",
                );
                return (
                  <tr>
                    <td className="font-medium">Impact validation</td>
                    <td className="text-dense text-ink-3">
                      Required before release
                    </td>
                    <td>
                      <BoardDecision approval={validation} />
                    </td>
                    <td className="font-mono text-meta text-ink-3">
                      {validation?.decidedAt
                        ? formatDate(validation.decidedAt)
                        : "—"}
                    </td>
                  </tr>
                );
              })()}
              {affected.map((deptId) => {
                const dept = departments.find((d) => d.id === deptId);
                const approval = change.approvals.find(
                  (a) =>
                    a.type === "department_signoff" && a.departmentId === deptId,
                );
                const confirmed = change.impacts.filter(
                  (i) => i.departmentId === deptId && i.status === "confirmed",
                ).length;
                const actions = change.tasks.filter(
                  (t) => t.departmentId === deptId && t.status !== "cancelled",
                ).length;
                return (
                  <tr key={deptId}>
                    <td className="font-medium">{dept?.name ?? deptId}</td>
                    <td className="text-dense text-ink-3">
                      {confirmed > 0
                        ? plural(confirmed, "confirmed impact")
                        : plural(actions, "open action")}
                    </td>
                    <td>
                      <BoardDecision approval={approval} />
                    </td>
                    <td className="font-mono text-meta text-ink-3">
                      {approval?.decidedAt ? formatDate(approval.decidedAt) : "—"}
                    </td>
                  </tr>
                );
              })}
              {(() => {
                const release = change.approvals.find(
                  (a) => a.type === "release",
                );
                return (
                  <tr>
                    <td className="font-medium">Release authority</td>
                    <td className="text-dense text-ink-3">
                      Required —{" "}
                      {CHANGE_CLASS_LABEL[change.changeClass].toLowerCase()} change
                    </td>
                    <td>
                      <BoardDecision approval={release} />
                    </td>
                    <td className="font-mono text-meta text-ink-3">
                      {release?.decidedAt ? formatDate(release.decidedAt) : "—"}
                    </td>
                  </tr>
                );
              })()}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line bg-raised px-4 py-2 text-meta leading-relaxed text-ink-3">
          The board acts after readiness clears. A release decision authorizes the
          proposed revision to take effect; it does not close implementation.
        </div>
      </Panel>

      <Panel>
        <PanelHead
          title="Department sign-off"
          caption="Each affected department confirms its implementation is complete."
        />
        {affected.length === 0 ? (
          <div className="px-4 py-6 text-dense text-ink-3">
            No affected departments yet. Validate impacts first.
          </div>
        ) : (
          <div className="divide-y divide-line/70">
            {affected.map((deptId) => {
              const dept = departments.find((d) => d.id === deptId);
              const approval = change.approvals.find(
                (a) => a.type === "department_signoff" && a.departmentId === deptId,
              );
              const actor = users.find((u) => u.id === approval?.actorId);
              return (
                <div
                  key={deptId}
                  className="flex flex-wrap items-center gap-3 px-4 py-3"
                >
                  <span className="flex size-7 items-center justify-center rounded-[6px] border border-line bg-raised font-mono text-micro text-ink-2">
                    {dept?.short}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-dense font-medium">
                      {dept?.name}
                    </div>
                    <div className="text-meta text-ink-3">
                      {approval
                        ? approval.status === "approved"
                          ? `Signed by ${actor?.name ?? "—"} · ${approval.decidedAt ? formatDate(approval.decidedAt) : ""}`
                          : approval.status === "pending"
                            ? `Requested from ${actor?.name ?? "—"} · ${timeAgo(approval.requestedAt)}`
                            : `Rejected${approval.note ? ` · ${approval.note}` : ""}`
                        : "No sign-off requested"}
                    </div>
                  </div>
                  {approval ? (
                    <Chip
                      tone={
                        approval.status === "approved"
                          ? "good"
                          : approval.status === "pending"
                            ? "warn"
                            : "critical"
                      }
                      dot
                    >
                      {approval.status === "pending"
                        ? "Pending"
                        : approval.status === "approved"
                          ? "Approved"
                          : "Rejected"}
                    </Chip>
                  ) : manager ? (
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => requestSignoff(change.id, deptId)}
                    >
                      Request sign-off
                    </Button>
                  ) : (
                    <Chip>Not requested</Chip>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHead
          title="Approval records"
          caption="Every decision records an actor and a timestamp."
          action={
            manager ? (
              <Button
                size="sm"
                variant={
                  readiness?.state === "blocked" ? "default" : "primary"
                }
                onClick={() => {
                  if (readiness?.state === "blocked") {
                    navigate(`/readiness/${change.id}`);
                  } else {
                    requestRelease(change.id);
                  }
                }}
              >
                <Stamp size={12} />
                {readiness?.state === "blocked"
                  ? "Review blockers"
                  : "Request release"}
              </Button>
            ) : undefined
          }
        />
        {change.approvals.length === 0 ? (
          <div className="px-4 py-6 text-dense text-ink-3">
            No approvals recorded.
          </div>
        ) : (
          <div className="divide-y divide-line/70">
            {[...change.approvals]
              .sort(
                (a, b) =>
                  new Date(b.decidedAt ?? b.requestedAt).getTime() -
                  new Date(a.decidedAt ?? a.requestedAt).getTime(),
              )
              .map((a) => {
                const actor = users.find((u) => u.id === a.actorId);
                const dept = departments.find((d) => d.id === a.departmentId);
                return (
                  <div key={a.id} className="flex items-start gap-3 px-4 py-3">
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 flex-none items-center justify-center rounded-full",
                        a.status === "approved"
                          ? "bg-ready-soft text-ready"
                          : a.status === "pending"
                            ? "bg-risk-soft text-risk"
                            : "bg-blocked-soft text-blocked",
                      )}
                    >
                      {a.status === "approved" ? (
                        <Check size={12} />
                      ) : a.status === "pending" ? (
                        <CircleDashed size={12} />
                      ) : (
                        <X size={12} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-dense font-medium">
                        {a.type === "impact_validation"
                          ? "Impact assessment validated"
                          : a.type === "department_signoff"
                            ? `${dept?.name ?? "Department"} sign-off`
                            : a.type === "release"
                              ? "Release authorization"
                              : "Closure decision"}
                      </div>
                      <div className="mt-0.5 text-meta leading-relaxed text-ink-3">
                        {a.status === "pending"
                          ? `Awaiting ${actor?.name ?? "actor"} · requested ${timeAgo(a.requestedAt)}`
                          : `${a.status === "approved" ? "Approved" : "Rejected"} by ${actor?.name ?? "—"} · ${a.decidedAt ? formatDateFull(a.decidedAt) : ""}`}
                      </div>
                      {a.note && (
                        <div className="mt-1 text-meta text-ink-2">
                          “{a.note}”
                        </div>
                      )}
                    </div>
                    <Chip
                      tone={
                        a.status === "approved"
                          ? "good"
                          : a.status === "pending"
                            ? "warn"
                            : "critical"
                      }
                      dot
                    >
                      {a.status}
                    </Chip>
                  </div>
                );
              })}
          </div>
        )}
      </Panel>

      {change.status === "closed" && (
        <Callout tone="neutral" title="Closed change" icon={<BadgeCheck size={13} />}>
          This record is closed. Decisions, evidence, and audit history remain
          readable and cannot be modified.
        </Callout>
      )}
    </div>
  );
}

/* --------------------------------- modals --------------------------------- */

function AddImpactModal({
  open,
  onClose,
  change,
}: {
  open: boolean;
  onClose: () => void;
  change: Change;
}) {
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const addImpact = useDemo((s) => s.addImpact);
  const [category, setCategory] = useState<ImpactCategory>("manufacturing");
  const [itemName, setItemName] = useState("");
  const [description, setDescription] = useState("");
  const [source, setSource] = useState("");
  const [departmentId, setDepartmentId] = useState("dept_mfg");
  const [reviewerId, setReviewerId] = useState("");
  const [requiresAction, setRequiresAction] = useState(true);
  const [touched, setTouched] = useState(false);

  const reset = () => {
    setCategory("manufacturing");
    setItemName("");
    setDescription("");
    setSource("");
    setDepartmentId("dept_mfg");
    setReviewerId("");
    setRequiresAction(true);
    setTouched(false);
  };

  const valid = itemName.trim() && description.trim() && source.trim();

  return (
    <Modal
      open={open}
      onClose={() => {
        onClose();
        reset();
      }}
      title="Add impact"
      description="Record an operational dependency for validation. It will be proposed until an authorized reviewer confirms it."
      width={600}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setTouched(true);
              if (!valid) return;
              addImpact(change.id, {
                category,
                itemName: itemName.trim(),
                description: description.trim(),
                source: source.trim(),
                departmentId: departmentId as Change["impacts"][number]["departmentId"],
                requiresAction,
                reviewerId: reviewerId || undefined,
              });
              onClose();
              reset();
            }}
          >
            <Plus size={13} /> Add to assessment
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Impact category" required>
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value as ImpactCategory)}
            >
              {(Object.keys(CATEGORY_LABEL) as ImpactCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Responsible department" required>
            <Select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setReviewerId("");
              }}
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field
          label="Affected item"
          required
          error={touched && !itemName.trim() ? "Name the affected document, process, material, or requirement." : undefined}
        >
          <Input
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="e.g. Assembly work instruction AW-1142"
          />
        </Field>
        <Field
          label="Potential impact"
          required
          error={touched && !description.trim() ? "Describe the potential consequence." : undefined}
        >
          <Textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What might need to change, and why? Keep this factual."
          />
        </Field>
        <Field
          label="Source or reference"
          required
          error={touched && !source.trim() ? "Record where this dependency came from." : undefined}
          hint="A document, system export, or the person who identified it."
        >
          <Input
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="e.g. BOM diff · BRK-2041 rev C → D"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Assigned reviewer">
            <Select
              value={reviewerId}
              onChange={(e) => setReviewerId(e.target.value)}
            >
              <option value="">Department lead (default)</option>
              {users
                .filter((u) => u.departmentId === departmentId)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
            </Select>
          </Field>
          <div className="pt-6">
            <Checkbox
              checked={requiresAction}
              onChange={setRequiresAction}
              label="Requires implementation action"
              description="Uncheck for review-only impacts."
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}

function ImpactDecisionModal({
  changeId,
  decision,
  onClose,
}: {
  changeId: string;
  decision: { impact: Impact; action: "confirm" | "reject" | "needs_info" } | null;
  onClose: () => void;
}) {
  const setImpactStatus = useDemo((s) => s.setImpactStatus);
  const [rationale, setRationale] = useState("");
  const status: ImpactStatus | null =
    decision?.action === "confirm"
      ? "confirmed"
      : decision?.action === "reject"
        ? "rejected"
        : decision
          ? "needs_info"
          : null;

  if (!decision) return null;

  return (
    <Modal
      open={Boolean(decision)}
      onClose={() => {
        setRationale("");
        onClose();
      }}
      title={
        decision.action === "confirm"
          ? "Confirm this impact"
          : decision.action === "reject"
            ? "Reject this impact"
            : "Request more information"
      }
      description={decision.impact.itemName}
      footer={
        <>
          <Button
            variant="ghost"
            onClick={() => {
              setRationale("");
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            variant={decision.action === "reject" ? "danger" : "primary"}
            onClick={() => {
              if (decision.action === "reject" && !rationale.trim()) return;
              const ok = setImpactStatus(
                changeId,
                decision.impact.id,
                status!,
                rationale.trim() || undefined,
              );
              if (ok) {
                setRationale("");
                onClose();
              }
            }}
          >
            {decision.action === "confirm"
              ? "Confirm impact"
              : decision.action === "reject"
                ? "Reject impact"
                : "Request information"}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Callout
          tone={decision.action === "confirm" ? "good" : decision.action === "reject" ? "warn" : "info"}
          icon={decision.action === "confirm" ? <Check size={13} /> : <AlertTriangle size={13} />}
        >
          {decision.action === "confirm"
            ? "Confirming makes this impact eligible for implementation actions. It remains visible in the assessment."
            : decision.action === "reject"
              ? "Rejection requires a recorded rationale. The impact is excluded from readiness but stays on record."
              : "The impact remains open and continues to block impact validation until resolved."}
        </Callout>
        <Field
          label={
            decision.action === "reject"
              ? "Rationale (required)"
              : "Validation note"
          }
          required={decision.action === "reject"}
          hint={
            decision.action === "reject"
              ? "Explain the evidence that makes this dependency irrelevant."
              : "Optional context for the audit trail."
          }
        >
          <Textarea
            rows={3}
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder={
              decision.action === "reject"
                ? "e.g. Service kits use a separate bracket part number and are outside this change."
                : "e.g. Confirmed with manufacturing engineering on the line walk."
            }
            autoFocus
          />
        </Field>
      </div>
    </Modal>
  );
}

function CreateActionModal({
  change,
  impact,
  onClose,
}: {
  change: Change;
  impact: Impact | null;
  onClose: () => void;
}) {
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const addTask = useDemo((s) => s.addTask);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [departmentId, setDepartmentId] = useState("dept_mfg");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<Priority>("high");
  const [dueDate, setDueDate] = useState(inDaysInput(5));
  const [evidenceRequired, setEvidenceRequired] = useState(true);
  const [initialised, setInitialised] = useState<string | null>(null);

  if (impact && initialised !== impact.id) {
    setInitialised(impact.id);
    setTitle(`Resolve ${impact.itemName.toLowerCase()}`);
    setDescription(impact.description);
    setDepartmentId(impact.departmentId);
    setAssigneeId(
      users.find((u) => u.id === impact.reviewerId)?.id ??
        users.find((u) => u.departmentId === impact.departmentId)?.id ??
        "",
    );
  }

  const valid = Boolean(impact && title.trim() && assigneeId && dueDate);

  return (
    <Modal
      open={Boolean(impact)}
      onClose={() => {
        setInitialised(null);
        onClose();
      }}
      title="Create action"
      description={
        impact
          ? `Linked to confirmed impact · ${impact.itemName}`
          : "Create an owned action"
      }
      width={620}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() => {
              if (!impact || !valid) return;
              addTask(change.id, {
                impactId: impact.id,
                title: title.trim(),
                description: description.trim(),
                departmentId: departmentId as Impact["departmentId"],
                assigneeId,
                priority,
                dueDate,
                evidenceRequired,
              });
              setInitialised(null);
              onClose();
            }}
          >
            <Plus size={13} /> Create action
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <Field label="Action title" required>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Update assembly work instruction AW-1142"
          />
        </Field>
        <Field label="Instructions" hint="What must be done, and what does done look like?">
          <Textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Department" required>
            <Select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                const first = users.find((u) => u.departmentId === e.target.value);
                setAssigneeId(first?.id ?? "");
              }}
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Owner"
            required
            error={!assigneeId ? "Every action needs an accountable owner." : undefined}
          >
            <Select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Select an owner</option>
              {users
                .filter((u) => u.departmentId === departmentId)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} · {ROLE_LABEL[u.role]}
                  </option>
                ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Priority">
            <Select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              {(["critical", "high", "medium", "low"] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Due date" required>
            <Input
              type="date"
              min={todayInput()}
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>
        </div>
        <Checkbox
          checked={evidenceRequired}
          onChange={setEvidenceRequired}
          label="Evidence required before submission"
          description="The assignee cannot submit for review without at least one attached file."
        />
      </div>
    </Modal>
  );
}

function ChangeDecisionModal({
  open,
  onClose,
  change,
}: {
  open: boolean;
  onClose: () => void;
  change: Change;
}) {
  const rejectChange = useDemo((s) => s.rejectChange);
  const returnForRevision = useDemo((s) => s.returnForRevision);
  const [note, setNote] = useState("");

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record a review decision"
      description="Return the change to the initiator for revision, or reject it. The decision, rationale, actor, and timestamp are recorded permanently."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="default"
            disabled={!note.trim()}
            onClick={() => {
              returnForRevision(change.id, note.trim());
              setNote("");
              onClose();
            }}
          >
            <RotateCcw size={13} /> Return for revision
          </Button>
          <Button
            variant="danger"
            disabled={!note.trim()}
            onClick={() => {
              rejectChange(change.id, note.trim());
              setNote("");
              onClose();
            }}
          >
            <XCircle size={13} /> Reject change
          </Button>
        </>
      }
    >
      <Field
        label="Decision rationale"
        required
        hint="Rejecting cancels dependent actions; returning keeps the change in a draft state."
      >
        <Textarea
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Explain why this change should not proceed as proposed."
          autoFocus
        />
      </Field>
    </Modal>
  );
}
