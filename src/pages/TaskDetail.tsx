import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Link2,
  Paperclip,
  RotateCcw,
  Send,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import {
  canCompleteTask,
  canManageWorkflow,
  canReviewTask,
  useCurrentUser,
  useDemo,
} from "../lib/store";
import { TASK_LABEL } from "../lib/types";
import {
  cn,
  dueLabel,
  formatDate,
  formatDateFull,
  isDueOverdue,
  plural,
} from "../lib/utils";
import {
  ChangeStatusChip,
  DeptTag,
  DueCell,
  PageHeader,
  PriorityChip,
  TaskStatusChip,
  UserCell,
} from "../components/pieces";
import {
  Avatar,
  Button,
  Callout,
  Chip,
  EmptyState,
  Field,
  FileGlyph,
  Panel,
  PanelHead,
  Select,
  Textarea,
  UploadButton,
} from "../components/ui";

export function TaskDetailPage({ taskId }: { taskId: string }) {
  const changes = useDemo((s) => s.changes);
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const user = useCurrentUser();
  const submitTask = useDemo((s) => s.submitTask);
  const reviewTask = useDemo((s) => s.reviewTask);
  const addEvidence = useDemo((s) => s.addEvidence);
  const updateTask = useDemo((s) => s.updateTask);
  const navigate = useNavigate();

  const [notes, setNotes] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [reviewMode, setReviewMode] = useState<"approve" | "changes" | null>(null);

  const found = useMemo(() => {
    for (const change of changes) {
      const task = change.tasks.find((t) => t.id === taskId);
      if (task) return { change, task };
    }
    return null;
  }, [changes, taskId]);

  if (!found) {
    return (
      <div className="fade-up">
        <EmptyState
          title="Action not found"
          description="No action exists with this identifier. It may have been removed from the change record."
          action={<Button onClick={() => navigate("/tasks")}>Back to actions</Button>}
        />
      </div>
    );
  }

  const { change, task } = found;
  const assignee = users.find((u) => u.id === task.assigneeId);
  const reviewer = users.find((u) => u.id === task.reviewerId);
  const department = departments.find((d) => d.id === task.departmentId);
  const impact = change.impacts.find((i) => i.id === task.impactId);
  const mine = canCompleteTask(user, task);
  const reviewerUser = canReviewTask(user, task);
  const overdue =
    task.status !== "approved" &&
    task.status !== "cancelled" &&
    isDueOverdue(task.dueDate);
  const canSubmit =
    mine &&
    ["not_started", "in_progress", "blocked", "changes_requested"].includes(
      task.status,
    );
  const canDecide = reviewerUser && task.status === "submitted";

  const statusHelp = (() => {
    switch (task.status) {
      case "not_started":
        return "Work has not started. Assign an owner and begin updating the affected document or process.";
      case "in_progress":
        return "Work is underway. Attach evidence before submitting for review.";
      case "blocked":
        return "This action is blocked. Resolve the dependency or escalate to the change owner.";
      case "submitted":
        return "A reviewer must approve the work or request changes.";
      case "changes_requested":
        return "The reviewer requested changes. Update the work, add evidence, and resubmit.";
      case "approved":
        return "Approved and recorded. This action contributes to production readiness.";
      case "cancelled":
        return "Cancelled because the parent change was rejected or the action is no longer needed.";
    }
  })();

  return (
    <div className="fade-up">
      <div className="mb-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-dense text-ink-3 hover:text-ink"
        >
          <ArrowLeft size={12} />
          Back
        </button>
        <Link
          to={`/changes/${change.id}?tab=actions`}
          className="inline-flex items-center gap-1.5 text-dense text-ink-3 hover:text-accent-ink"
        >
          View in change <ArrowUpRight size={11} />
        </Link>
      </div>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="id text-dense font-medium text-ink">{task.id}</span>
              <TaskStatusChip status={task.status} />
              <PriorityChip priority={task.priority} />
              {overdue && <Chip tone="critical">Overdue</Chip>}
              {task.evidenceRequired && task.evidence.length === 0 && (
                <Chip tone="warn">Evidence required</Chip>
              )}
            </div>
            <h1 className="mt-2 max-w-[760px] text-page font-semibold">
              {task.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-dense text-ink-3">
              <Link
                to={`/changes/${change.id}`}
                className="inline-flex items-center gap-1.5 font-medium text-ink-2 hover:text-accent-ink"
              >
                <span className="id">{change.code}</span>
                {change.title}
              </Link>
              <span className="text-ink-3">·</span>
              <DeptTag department={department} />
            </div>
          </div>
          <div className="flex flex-none items-center gap-2">
            {canSubmit && (
              <Button
                variant="primary"
                onClick={() => {
                  submitTask(change.id, task.id, notes);
                }}
              >
                <Send size={13} />
                Submit for review
              </Button>
            )}
            {canDecide && (
              <>
                <Button
                  variant="default"
                  onClick={() => setReviewMode("changes")}
                >
                  <RotateCcw size={13} />
                  Request changes
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    const ok = reviewTask(change.id, task.id, "approve", reviewNote);
                    if (ok) setReviewMode(null);
                  }}
                >
                  <BadgeCheck size={13} />
                  Approve action
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="border-t border-line bg-raised/40 px-5 py-3 text-dense text-ink-2">
          {statusHelp}
        </div>
      </Panel>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Panel className="p-5">
            <div className="kicker mb-2">What needs to be done</div>
            <p className="text-body leading-relaxed text-ink-2">
              {task.description}
            </p>
            {task.completionNotes && (
              <div className="mt-4 rounded-[6px] border border-line bg-raised px-3.5 py-3">
                <div className="text-meta font-semibold uppercase tracking-[0.1em] text-ink-3">
                  Latest completion note
                </div>
                <p className="mt-1 text-dense leading-relaxed text-ink-2">
                  {task.completionNotes}
                </p>
              </div>
            )}
            {task.reviewNote && (
              <div className="mt-3">
                <Callout
                  tone={task.status === "changes_requested" ? "warn" : "good"}
                  title={task.status === "changes_requested" ? "Reviewer requested changes" : "Reviewer note"}
                >
                  {task.reviewNote}
                </Callout>
              </div>
            )}
          </Panel>

          {canSubmit && (
            <Panel className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="kicker mb-1">Submit work</div>
                  <p className="text-dense leading-relaxed text-ink-3">
                    Attach evidence, add a completion note, then submit for review. If
                    evidence is required, submission is blocked until a file is attached.
                  </p>
                </div>
              </div>
              <Field
                label="Completion note"
                hint="Describe what was updated and where the evidence lives."
                className="mt-4"
              >
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder="Updated AW-1142 rev D with 7 mm clamp offset and torque sequence. Attached draft for review."
                />
              </Field>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <UploadButton
                  variant="default"
                  size="sm"
                  label="Attach evidence"
                  onPick={(file) => {
                    addEvidence(change.id, task.id, {
                      name: file.name,
                      kind: "other",
                      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                    });
                  }}
                />
                <span className="text-dense text-ink-3">
                  {task.evidenceRequired
                    ? "Evidence is required for this action."
                    : "Evidence is optional but recommended."}
                </span>
              </div>
            </Panel>
          )}

          {canDecide && (
            <Panel className="p-5">
              <div className="kicker mb-1">Review decision</div>
              <p className="text-dense leading-relaxed text-ink-3">
                Approving means the work is verified and counts toward readiness.
                Requesting changes keeps the action open and notifies the assignee.
              </p>
              <Field
                label={reviewMode === "changes" ? "What needs to change (required)" : "Review note (optional for approval)"}
                className="mt-4"
              >
                <Textarea
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  rows={3}
                  placeholder={
                    reviewMode === "changes"
                      ? "Explain what is missing or incorrect..."
                      : "Optional note for the record..."
                  }
                />
              </Field>
              <div className="mt-3 flex items-center gap-2">
                <Button
                  variant="default"
                  onClick={() => {
                    const ok = reviewTask(change.id, task.id, "changes", reviewNote);
                    if (ok) {
                      setReviewMode(null);
                      setReviewNote("");
                    }
                  }}
                >
                  <RotateCcw size={13} />
                  Request changes
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    const ok = reviewTask(change.id, task.id, "approve", reviewNote);
                    if (ok) {
                      setReviewMode(null);
                      setReviewNote("");
                    }
                  }}
                >
                  <BadgeCheck size={13} />
                  Approve
                </Button>
              </div>
            </Panel>
          )}

          <Panel>
            <PanelHead
              title="Evidence"
              caption={
                task.evidenceRequired
                  ? "Evidence is required before this action can be approved for readiness."
                  : "Attached records supporting completion."
              }
              action={
                <UploadButton
                  size="sm"
                  label="Add file"
                  onPick={(file) => {
                    addEvidence(change.id, task.id, {
                      name: file.name,
                      kind: "other",
                      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
                    });
                  }}
                />
              }
            />
            {task.evidence.length === 0 ? (
              <div className="px-4 py-8">
                <EmptyState
                  icon={<Paperclip size={15} />}
                  title="No evidence attached"
                  description={
                    task.evidenceRequired
                      ? "This action cannot be submitted for completion until evidence is attached."
                      : "Attach the revised document, inspection record, or supplier confirmation when available."
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-line/70">
                {task.evidence.map((ev) => {
                  const uploader = users.find((u) => u.id === ev.uploadedById);
                  return (
                    <div key={ev.id} className="flex items-center gap-3 px-4 py-3">
                      <FileGlyph kind={ev.kind} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-dense font-medium">{ev.name}</div>
                        <div className="mt-0.5 text-meta text-ink-3">
                          {ev.revision ? `Rev ${ev.revision} · ` : ""}
                          {uploader?.name ?? "Unknown"} · {formatDate(ev.uploadedAt)} · {ev.sizeLabel}
                        </div>
                      </div>
                      <Chip tone="neutral">{ev.kind}</Chip>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          {impact && (
            <Panel className="p-4">
              <div className="kicker mb-2">Linked impact</div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-meta text-ink-3">{impact.id}</span>
                    <Chip tone={impact.status === "confirmed" ? "good" : "warn"} dot>
                      {impact.status}
                    </Chip>
                  </div>
                  <div className="mt-1 text-body font-semibold">{impact.itemName}</div>
                  <p className="mt-1 text-dense leading-relaxed text-ink-3">
                    {impact.description}
                  </p>
                </div>
                <Link
                  to={`/changes/${change.id}?tab=impact`}
                  className="flex-none text-dense font-medium text-ink-2 hover:text-accent-ink"
                >
                  View impact
                </Link>
              </div>
            </Panel>
          )}
        </div>

        <aside className="space-y-4">
          <Panel>
            <PanelHead title="Action details" />
            <dl className="px-4 py-2">
              <Row label="Assignee">
                <UserCell user={assignee} />
              </Row>
              <Row label="Reviewer">
                <UserCell user={reviewer} />
              </Row>
              <Row label="Department">
                <DeptTag department={department} />
              </Row>
              <Row label="Due date">
                <span className={cn(overdue && "font-semibold text-blocked")}>
                  {formatDate(task.dueDate)}
                </span>
                {overdue && (
                  <span className="ml-1.5 text-meta font-medium text-blocked">
                    · {dueLabel(task.dueDate)}
                  </span>
                )}
              </Row>
              <Row label="Created">{formatDate(task.createdAt)}</Row>
              <Row label="Updated">{formatDate(task.updatedAt)}</Row>
              {task.submittedAt && (
                <Row label="Submitted">{formatDateFull(task.submittedAt)}</Row>
              )}
              {task.approvedAt && (
                <Row label="Approved">{formatDateFull(task.approvedAt)}</Row>
              )}
              <Row label="Evidence">
                {plural(task.evidence.length, "file")}
                {task.evidenceRequired && task.evidence.length === 0 && (
                  <span className="ml-1 text-blocked">· required</span>
                )}
              </Row>
            </dl>
          </Panel>

          <Panel className="p-4">
            <div className="kicker mb-2">Readiness effect</div>
            {task.status === "approved" ? (
              <div className="flex items-start gap-2 text-dense text-ready">
                <CheckCircle2 size={14} className="mt-0.5 flex-none" />
                <span>
                  This action is approved and no longer blocks release readiness for{" "}
                  <span className="font-mono">{change.code}</span>.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-dense text-ink-2">
                <Clock3 size={14} className="mt-0.5 flex-none text-blocked" />
                <span>
                  This action still blocks production readiness until it is approved
                  {task.evidenceRequired ? " with required evidence" : ""}.
                </span>
              </div>
            )}
            <Link
              to={`/readiness/${change.id}`}
              className="mt-3 inline-flex items-center gap-1 text-dense font-semibold text-ink hover:text-accent-ink"
            >
              Open readiness review <ArrowRight size={11} />
            </Link>
          </Panel>

          <Panel className="p-4">
            <div className="kicker mb-2">Change context</div>
            <div className="space-y-2 text-dense">
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-3">Status</span>
                <ChangeStatusChip status={change.status} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-3">Effectivity</span>
                <span>{formatDate(change.targetDate)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink-3">Owner</span>
                <span>{users.find((u) => u.id === change.ownerId)?.name}</span>
              </div>
            </div>
          </Panel>

          {!mine && !reviewerUser && !canManageWorkflow(user) && (
            <Callout tone="neutral" title="View only">
              You can view this action, but only the assignee, reviewer, or a change
              manager can update it.
            </Callout>
          )}
        </aside>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line/60 py-2 last:border-0">
      <dt className="flex-none pt-0.5 text-meta text-ink-3">{label}</dt>
      <dd className="min-w-0 text-right text-dense leading-snug">{children}</dd>
    </div>
  );
}
