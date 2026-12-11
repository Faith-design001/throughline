import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock3,
  Lock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  canManageWorkflow,
  useChange,
  useCurrentUser,
  useDemo,
  useReadiness,
} from "../lib/store";
import { computeReadiness } from "../lib/readiness";
import type { Change, Readiness, ReadinessGate } from "../lib/types";
import { cn, formatDate, plural } from "../lib/utils";
import {
  ChangeStatusChip,
  DeptTag,
  PageHeader,
  ReadinessChip,
  SummaryStat,
  UserCell,
} from "../components/pieces";
import {
  Button,
  Callout,
  Chip,
  EmptyState,
  Field,
  Modal,
  Panel,
  PanelHead,
  ProgressBar,
  Select,
  Textarea,
} from "../components/ui";

export function ReadinessPage() {
  const changes = useDemo((s) => s.changes);
  const departments = useDemo((s) => s.departments);
  const policy = useDemo((s) => s.org.policy);
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"review" | "blocked" | "ready" | "all">("review");

  const rows = useMemo(() => {
    return changes
      .map((change) => ({
        change,
        readiness: computeReadiness(change, policy, departments),
      }))
      .filter(({ change }) => !["draft", "cancelled"].includes(change.status));
  }, [changes, policy, departments]);

  const counts = useMemo(() => ({
    blocked: rows.filter((r) => r.readiness.state === "blocked").length,
    ready: rows.filter((r) => r.readiness.state === "ready").length,
    atRisk: rows.filter((r) => r.readiness.state === "at_risk").length,
  }), [rows]);

  const filtered = rows.filter(({ change, readiness }) => {
    if (filter === "all") return true;
    if (filter === "blocked") return readiness.state === "blocked";
    if (filter === "ready") return readiness.state === "ready";
    return ["under_readiness", "awaiting_implementation", "awaiting_release", "impact_assessment", "impact_validation"].includes(change.status);
  }).sort((a, b) => {
    const rank = (r: Readiness) => r.state === "blocked" ? 0 : r.state === "at_risk" ? 1 : 2;
    return rank(a.readiness) - rank(b.readiness);
  });

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Release control"
        title="Production readiness"
        description="Readiness is calculated from explicit gates: validated impacts, assigned owners, evidence, approvals, and due dates. It is not a task-completion percentage, and it is not release authorization."
        actions={
          <div className="flex items-center gap-2 rounded-[6px] border border-line bg-raised px-3 py-2 text-dense text-ink-2">
            <ShieldCheck size={13} className="text-ink-3" />
            Policy: {policy.requireEvidence ? "evidence required" : "evidence optional"} · {policy.overdueBlocksRelease ? "overdue blocks" : "overdue flags"}
          </div>
        }
      />

      <Panel className="mb-4 overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-line md:grid-cols-4">
          <SummaryStat label="Blocked" value={counts.blocked} tone="critical" meta="mandatory gates failed" onClick={() => setFilter("blocked")} />
          <SummaryStat label="At risk / exception" value={counts.atRisk} tone="warn" meta="needs attention" onClick={() => setFilter("review")} />
          <SummaryStat label="Ready for approval" value={counts.ready} tone="good" meta="gates clear" onClick={() => setFilter("ready")} />
          <SummaryStat label="Under review" value={rows.length} meta="changes evaluated" onClick={() => setFilter("all")} />
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line px-4 py-3">
          {(["review", "blocked", "ready", "all"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setFilter(v)}
              className={cn(
                "rounded-[6px] px-2.5 py-1.5 text-dense font-medium transition-colors",
                filter === v ? "bg-sunken text-ink" : "text-ink-3 hover:bg-raised hover:text-ink",
              )}
            >
              {v === "review" ? "Needs review" : v === "blocked" ? "Blocked" : v === "ready" ? "Ready" : "All"}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="table-wrap">
            <thead>
              <tr>
                <th>Change</th>
                <th>Status</th>
                <th>Readiness</th>
                <th>Gates</th>
                <th>Blockers</th>
                <th>Effectivity</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ change, readiness }) => {
                const passed = readiness.gates.filter((g) => g.passed || g.waivedBy).length;
                return (
                  <tr key={change.id} data-clickable="true" onClick={() => navigate(`/readiness/${change.id}`)}>
                    <td className="max-w-[360px]">
                      <div className="flex items-center gap-2">
                        <span className="id">{change.code}</span>
                        {change.priority === "critical" && <Chip tone="critical">Critical</Chip>}
                      </div>
                      <div className="mt-0.5 truncate text-body font-medium">{change.title}</div>
                      <div className="mt-0.5 truncate text-meta text-ink-3">
                        {change.componentCode} · {change.component}
                      </div>
                    </td>
                    <td><ChangeStatusChip status={change.status} /></td>
                    <td><ReadinessChip readiness={readiness} /></td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-20">
                          <ProgressBar
                            value={(passed / readiness.gates.length) * 100}
                            tone={readiness.state === "blocked" ? "critical" : readiness.state === "at_risk" ? "warn" : "good"}
                          />
                        </div>
                        <span className="font-mono text-meta text-ink-3">{passed}/{readiness.gates.length}</span>
                      </div>
                    </td>
                    <td>
                      {readiness.mandatoryBlockers > 0 ? (
                        <span className="inline-flex items-center gap-1 text-dense font-medium text-blocked">
                          <AlertTriangle size={11} />
                          {plural(readiness.mandatoryBlockers, "mandatory")}
                        </span>
                      ) : readiness.blockerCount > 0 ? (
                        <span className="text-dense text-risk">{plural(readiness.blockerCount, "risk")}</span>
                      ) : (
                        <span className="text-dense text-ready">None</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-dense text-ink-2">{formatDate(change.targetDate)}</td>
                    <td className="text-ink-3"><ArrowRight size={13} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <EmptyState
            icon={<ShieldCheck size={15} />}
            title="No changes in this view"
            description="Readiness appears here once a change has been submitted and assessed."
          />
        )}
      </Panel>
    </div>
  );
}

/* ------------------------- per-change readiness review ------------------------ */

export function ReadinessDetailPage({ id }: { id: string }) {
  const change = useChange(id);
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const policy = useDemo((s) => s.org.policy);
  const readiness = useReadiness(change);
  const user = useCurrentUser();
  const navigate = useNavigate();
  const requestRelease = useDemo((s) => s.requestRelease);
  const authorizeException = useDemo((s) => s.authorizeException);

  const [exceptionGate, setExceptionGate] = useState<ReadinessGate | null>(null);
  const [reason, setReason] = useState("");
  const [scope, setScope] = useState("");

  if (!change || !readiness) {
    return (
      <div className="fade-up">
        <EmptyState
          title="Change not found"
          description="No change record with this identifier exists."
          action={<Button onClick={() => navigate("/readiness")}>Back to readiness</Button>}
        />
      </div>
    );
  }

  const manager = canManageWorkflow(user);
  const releaseApproval = change.approvals.find((a) => a.type === "release" && a.status === "pending");
  const canRequestRelease =
    manager &&
    !releaseApproval &&
    change.status !== "released" &&
    change.status !== "closed" &&
    change.status !== "rejected" &&
    change.status !== "implemented";

  const gateIcon = (gate: ReadinessGate) => {
    if (gate.waivedBy) return <ShieldAlert size={14} className="text-risk" />;
    if (gate.passed) return <CheckCircle2 size={14} className="text-ready" />;
    if (gate.required) return <XCircle size={14} className="text-blocked" />;
    return <AlertTriangle size={14} className="text-risk" />;
  };

  return (
    <div className="fade-up">
      <div className="mb-3">
        <button type="button" onClick={() => navigate("/readiness")} className="inline-flex items-center gap-1.5 text-dense text-ink-3 hover:text-ink">
          <ArrowLeft size={12} />
          All readiness reviews
        </button>
      </div>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link to={`/changes/${change.id}`} className="id text-dense font-medium text-ink hover:text-accent-ink">{change.code}</Link>
              <ChangeStatusChip status={change.status} />
              <ReadinessChip readiness={readiness} />
            </div>
            <h1 className="mt-2 text-page font-semibold">{change.title}</h1>
            <p className="mt-1.5 max-w-[760px] text-body leading-relaxed text-ink-3">{readiness.summary}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="default" onClick={() => navigate(`/changes/${change.id}`)}>
              Open change
            </Button>
            {canRequestRelease && (
              <Button
                variant="primary"
                disabled={readiness.state === "blocked"}
                onClick={() => requestRelease(change.id)}
                title={readiness.state === "blocked" ? "Resolve mandatory blockers or authorize an exception" : undefined}
              >
                <BadgeCheck size={13} />
                Request release approval
              </Button>
            )}
            {releaseApproval && (
              <Chip tone="info">Release decision pending</Chip>
            )}
          </div>
        </div>
        {readiness.state === "blocked" && (
          <div className="border-t border-line bg-blocked-soft/40 px-5 py-3 text-dense text-blocked">
            <span className="font-semibold">Release blocked.</span> {plural(readiness.mandatoryBlockers, "mandatory condition")} unresolved. A change manager may resolve the issue or authorize a scoped exception with a recorded reason.
          </div>
        )}
        {readiness.hasExceptions && (
          <div className="border-t border-line bg-risk-soft/50 px-5 py-3 text-dense text-risk">
            <span className="font-semibold">Exception in effect.</span> This change can move forward only because a named person authorized a recorded exception. The exception does not erase the underlying condition.
          </div>
        )}
      </Panel>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          {readiness.gates.map((gate) => (
            <Panel key={gate.key} className="overflow-hidden">
              <div className="flex items-start justify-between gap-4 px-4 py-4">
                <div className="flex min-w-0 gap-3">
                  <span className="mt-0.5 flex-none">{gateIcon(gate)}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-body font-semibold">{gate.label}</h3>
                      {gate.required ? (
                        <Chip tone={gate.passed || gate.waivedBy ? "neutral" : "critical"}>Mandatory</Chip>
                      ) : (
                        <Chip tone="warn">Risk flag</Chip>
                      )}
                      {gate.waivedBy && <Chip tone="warn">Exception authorized</Chip>}
                    </div>
                    <p className="mt-1 text-dense leading-relaxed text-ink-3">{gate.description}</p>
                  </div>
                </div>
                <div className="flex flex-none items-center gap-3">
                  <span className="font-mono text-dense text-ink-3">{gate.done}/{gate.total}</span>
                  {!gate.passed && !gate.waivedBy && manager && policy.allowExceptions && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setExceptionGate(gate);
                        setReason("");
                        setScope(`${change.code} · ${gate.label}`);
                      }}
                    >
                      Authorize exception
                    </Button>
                  )}
                </div>
              </div>

              {gate.waivedBy && (
                <div className="border-t border-line bg-risk-soft/30 px-4 py-3">
                  <div className="text-dense font-semibold text-risk">Authorized exception</div>
                  <p className="mt-1 text-dense leading-relaxed text-ink-2">{gate.waivedBy.reason}</p>
                  <div className="mt-1.5 text-meta text-ink-3">
                    Scope: {gate.waivedBy.scope} · By {users.find((u) => u.id === gate.waivedBy?.authorizedById)?.name ?? "Unknown"} · {formatDate(gate.waivedBy.createdAt)}
                  </div>
                </div>
              )}

              {gate.blockers.length > 0 && !gate.waivedBy && (
                <div className="border-t border-line">
                  {gate.blockers.map((b, i) => (
                    <div key={`${gate.key}-${i}`} className="flex items-center justify-between gap-3 border-b border-line/60 px-4 py-2.5 last:border-0">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className={cn("mt-[6px] size-[5px] flex-none rounded-full", gate.required ? "bg-blocked" : "bg-risk")} />
                        <div className="min-w-0">
                          <div className="truncate text-dense">{b.label}</div>
                          {b.meta && <div className="mt-0.5 text-meta text-ink-3">{b.meta}</div>}
                        </div>
                      </div>
                      <div className="flex flex-none items-center gap-2">
                        {b.taskId && (
                          <Link to={`/tasks/${b.taskId}`} className="text-dense font-medium text-ink-2 hover:text-accent-ink">
                            Open action
                          </Link>
                        )}
                        {b.impactId && (
                          <Link to={`/changes/${change.id}?tab=impact`} className="text-dense font-medium text-ink-2 hover:text-accent-ink">
                            View impact
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {gate.blockers.length === 0 && gate.passed && (
                <div className="border-t border-line px-4 py-2.5 text-dense text-ready">
                  Gate satisfied.
                </div>
              )}
            </Panel>
          ))}
        </div>

        <aside className="space-y-4">
          <Panel className="p-4">
            <div className="kicker mb-3">Release decision</div>
            <div className="space-y-3 text-dense leading-relaxed text-ink-2">
              <div className="flex gap-2">
                <span className="mt-0.5 text-ink-3"><Lock size={13} /></span>
                <p><span className="font-semibold text-ink">Readiness is not authorization.</span> A cleared gate set means the change is ready to be considered — an authorized person must still approve release.</p>
              </div>
              <div className="flex gap-2">
                <span className="mt-0.5 text-ink-3"><ShieldAlert size={13} /></span>
                <p>Exceptions are visible, scoped, named, and permanent in the audit trail.</p>
              </div>
            </div>
            {canRequestRelease && (
              <Button
                variant="primary"
                className="mt-4 w-full"
                disabled={readiness.state === "blocked"}
                onClick={() => requestRelease(change.id)}
              >
                Request release approval
              </Button>
            )}
            {releaseApproval && (
              <div className="mt-4">
                <Callout tone="info" title="Pending release decision">
                  Awaiting {users.find((u) => u.id === releaseApproval.actorId)?.name ?? "approver"}.
                </Callout>
              </div>
            )}
          </Panel>

          <Panel>
            <PanelHead title="Sign-offs" caption="Department confirmations" />
            {change.approvals.filter((a) => a.type === "department_signoff").length === 0 ? (
              <div className="px-4 py-5 text-dense text-ink-3">No sign-offs requested.</div>
            ) : (
              <div className="divide-y divide-line/70">
                {change.approvals
                  .filter((a) => a.type === "department_signoff")
                  .map((a) => {
                    const dept = departments.find((d) => d.id === a.departmentId);
                    const actor = users.find((u) => u.id === a.actorId);
                    return (
                      <div key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div>
                          <div className="text-dense font-medium">{dept?.name ?? "Department"}</div>
                          <div className="mt-0.5 text-meta text-ink-3">{actor?.name ?? "—"}</div>
                        </div>
                        <Chip tone={a.status === "approved" ? "good" : a.status === "rejected" ? "critical" : "warn"} dot>
                          {a.status}
                        </Chip>
                      </div>
                    );
                  })}
              </div>
            )}
          </Panel>

          <Panel className="p-4">
            <div className="kicker mb-2">Policy</div>
            <ul className="space-y-1.5 text-dense text-ink-2">
              <li className="flex justify-between gap-3"><span className="text-ink-3">Impact validation</span><span>{policy.requireImpactValidation ? "Required" : "Optional"}</span></li>
              <li className="flex justify-between gap-3"><span className="text-ink-3">Evidence</span><span>{policy.requireEvidence ? "Required" : "Optional"}</span></li>
              <li className="flex justify-between gap-3"><span className="text-ink-3">Department sign-off</span><span>{policy.requireDepartmentSignoff ? "Required" : "Optional"}</span></li>
              <li className="flex justify-between gap-3"><span className="text-ink-3">Overdue actions</span><span>{policy.overdueBlocksRelease ? "Block release" : "Flag risk"}</span></li>
              <li className="flex justify-between gap-3"><span className="text-ink-3">Exceptions</span><span>{policy.allowExceptions ? "Allowed with record" : "Not allowed"}</span></li>
            </ul>
            <Link to="/settings/policy" className="mt-3 inline-flex items-center gap-1 text-dense font-medium text-ink-2 hover:text-accent-ink">
              Configure policy <ArrowRight size={10} />
            </Link>
          </Panel>
        </aside>
      </div>

      <Modal
        open={!!exceptionGate}
        onClose={() => setExceptionGate(null)}
        title="Authorize readiness exception"
        description="An exception allows release review to proceed despite a failed gate. The reason, scope, and your identity are permanently recorded on the change."
        footer={
          <>
            <Button variant="default" onClick={() => setExceptionGate(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!reason.trim() || !scope.trim() || !exceptionGate}
              onClick={() => {
                if (!exceptionGate) return;
                authorizeException(change.id, exceptionGate.key, reason.trim(), scope.trim());
                setExceptionGate(null);
              }}
            >
              Authorize exception
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Callout tone="warn" title="This does not clear the blocker">
            The gate will remain visible as “waived by exception.” Use this only when the business risk is understood and accepted.
          </Callout>
          <Field label="Gate">
            <div className="rounded-[6px] border border-line bg-raised px-3 py-2 text-dense">
              {exceptionGate?.label}
            </div>
          </Field>
          <Field label="Reason" required>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} placeholder="Explain why release can proceed despite this unresolved condition..." />
          </Field>
          <Field label="Scope / constraint" required hint="What this exception covers (and does not cover).">
            <Textarea value={scope} onChange={(e) => setScope(e.target.value)} rows={2} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
