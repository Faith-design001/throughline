import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ShieldCheck,
  Stamp,
  XCircle,
} from "lucide-react";
import { useCurrentUser, useDemo } from "../lib/store";
import { computeReadiness } from "../lib/readiness";
import type { Approval, Change } from "../lib/types";
import { cn, formatDate, plural, timeAgo } from "../lib/utils";
import { ChangeStatusChip, PageHeader, ReadinessChip } from "../components/pieces";
import {
  Button,
  Callout,
  Chip,
  EmptyState,
  Field,
  Modal,
  Panel,
  PanelHead,
  Segmented,
  Textarea,
} from "../components/ui";

interface Row {
  change: Change;
  approval: Approval;
}

export function ApprovalsPage() {
  const user = useCurrentUser();
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const changes = useDemo((s) => s.changes);
  const policy = useDemo((s) => s.org.policy);
  const decide = useDemo((s) => s.decideApproval);
  const navigate = useNavigate();

  const [view, setView] = useState<"mine" | "pending" | "all">("mine");
  const [decision, setDecision] = useState<{
    row: Row;
    kind: "approved" | "rejected";
  } | null>(null);
  const [note, setNote] = useState("");

  const rows: Row[] = useMemo(
    () =>
      changes.flatMap((change) =>
        change.approvals.map((approval) => ({ change, approval })),
      ),
    [changes],
  );

  const mine = rows.filter((r) => r.approval.actorId === user.id && r.approval.status === "pending");
  const pending = rows.filter((r) => r.approval.status === "pending");
  const filtered = (view === "mine" ? mine : view === "pending" ? pending : rows).sort(
    (a, b) =>
      (a.approval.status === "pending" ? 0 : 1) - (b.approval.status === "pending" ? 0 : 1) ||
      new Date(b.approval.requestedAt).getTime() - new Date(a.approval.requestedAt).getTime(),
  );

  const label = (a: Approval) => {
    if (a.type === "release") return "Release authorization";
    if (a.type === "department_signoff") return "Department sign-off";
    if (a.type === "impact_validation") return "Impact validation";
    return "Closure";
  };

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Decisions"
        title="Approvals"
        description="Explicit decisions with named approvers. Readiness may be calculated by the system, but release and sign-off remain human authorizations recorded in the audit trail."
      />

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "mine", label: "Awaiting me", count: mine.length },
              { value: "pending", label: "All pending", count: pending.length },
              { value: "all", label: "All decisions", count: rows.length },
            ]}
          />
          <div className="text-meta text-ink-3">
            {plural(mine.length, "decision")} assigned to you
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<BadgeCheck size={15} />}
            title={view === "mine" ? "No decisions waiting for you" : "No approvals in this view"}
            description="When a change needs sign-off or release authorization, the request will appear here."
          />
        ) : (
          <div className="divide-y divide-line/70">
            {filtered.map(({ change, approval }) => {
              const actor = users.find((u) => u.id === approval.actorId);
              const requester = users.find((u) => u.id === approval.requestedById);
              const dept = departments.find((d) => d.id === approval.departmentId);
              const readiness = computeReadiness(change, policy, departments);
              const mineRow = approval.actorId === user.id && approval.status === "pending";
              return (
                <div key={approval.id} className="flex flex-wrap items-start gap-4 px-4 py-4">
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 flex-none items-center justify-center rounded-full",
                      approval.status === "approved"
                        ? "bg-ready-soft text-ready"
                        : approval.status === "rejected"
                          ? "bg-blocked-soft text-blocked"
                          : "bg-info-soft text-info",
                    )}
                  >
                    {approval.status === "approved" ? (
                      <CheckCircle2 size={14} />
                    ) : approval.status === "rejected" ? (
                      <XCircle size={14} />
                    ) : (
                      <Stamp size={14} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-body font-semibold">{label(approval)}</span>
                      <Chip
                        tone={
                          approval.status === "approved"
                            ? "good"
                            : approval.status === "rejected"
                              ? "critical"
                              : "warn"
                        }
                        dot
                      >
                        {approval.status}
                      </Chip>
                      {dept && <Chip tone="neutral">{dept.name}</Chip>}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-dense text-ink-2">
                      <Link to={`/changes/${change.id}`} className="inline-flex items-center gap-1.5 hover:text-accent-ink">
                        <span className="id">{change.code}</span>
                        <span className="font-medium">{change.title}</span>
                      </Link>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-3">
                      <span>Approver: <span className="text-ink-2">{actor?.name ?? "—"}</span></span>
                      <span>Requested by {requester?.name ?? "—"}</span>
                      <span>{timeAgo(approval.requestedAt)}</span>
                      {approval.decidedAt && <span>Decided {formatDate(approval.decidedAt)}</span>}
                    </div>
                    {approval.note && (
                      <div className="mt-2 rounded-[6px] border border-line bg-raised px-3 py-2 text-dense leading-relaxed text-ink-2">
                        {approval.note}
                      </div>
                    )}
                    {approval.type === "release" && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-meta text-ink-3">Current readiness:</span>
                        <ReadinessChip readiness={readiness} />
                        {readiness.state === "blocked" && (
                          <span className="text-meta text-blocked">
                            Blocked by {plural(readiness.mandatoryBlockers, "mandatory condition")}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-none items-center gap-2">
                    {mineRow ? (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => {
                            setNote("");
                            setDecision({ row: { change, approval }, kind: "rejected" });
                          }}
                        >
                          Reject
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setNote("");
                            setDecision({ row: { change, approval }, kind: "approved" });
                          }}
                        >
                          Approve
                        </Button>
                      </>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={() => navigate(`/changes/${change.id}?tab=approvals`)}>
                        Open <ArrowRight size={12} />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      <Modal
        open={!!decision}
        onClose={() => setDecision(null)}
        title={decision?.kind === "approved" ? "Approve decision" : "Reject decision"}
        description={
          decision
            ? `${label(decision.row.approval)} for ${decision.row.change.code}. This decision will be recorded with your name and timestamp.`
            : undefined
        }
        footer={
          <>
            <Button variant="default" onClick={() => setDecision(null)}>Cancel</Button>
            <Button
              variant={decision?.kind === "approved" ? "primary" : "danger"}
              onClick={() => {
                if (!decision) return;
                decide(
                  decision.row.change.id,
                  decision.row.approval.id,
                  decision.kind,
                  note,
                );
                setDecision(null);
              }}
            >
              {decision?.kind === "approved" ? "Confirm approval" : "Confirm rejection"}
            </Button>
          </>
        }
      >
        {decision?.row.approval.type === "release" && decision.kind === "approved" && (
          <Callout tone="warn" title="Release is an authorization" className="mb-4">
            Approving release means you authorize implementation for production. Make sure readiness conditions and any exceptions are acceptable.
          </Callout>
        )}
        <Field label="Note" hint={decision?.kind === "rejected" ? "A reason helps the owner know what to fix." : "Optional context for the record."}>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} placeholder={decision?.kind === "approved" ? "Optional approval note..." : "Explain the reason for rejection..."} />
        </Field>
      </Modal>
    </div>
  );
}
