import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSeedState, departments as seedDepartments } from "./seed";
import { computeReadiness } from "./readiness";
import type {
  Approval,
  Change,
  ChangeClass,
  ChangeDocument,
  ChangeEventType,
  ChangeStatus,
  DemoState,
  DepartmentId,
  Evidence,
  Impact,
  ImpactCategory,
  ImpactStatus,
  ImplementationTask,
  Notification,
  Policy,
  Priority,
  Readiness,
  Role,
  TaskStatus,
  Toast,
  ToastTone,
  User,
} from "./types";
import { initialsOf, uid } from "./utils";

const nowIso = () => new Date().toISOString();
const findUser = (users: User[], id: string) => users.find((u) => u.id === id);

function log(
  change: Change,
  type: ChangeEventType,
  actorId: string,
  summary: string,
  detail?: string,
): Change {
  return {
    ...change,
    events: [
      {
        id: uid("EVT"),
        changeId: change.id,
        type,
        actorId,
        at: nowIso(),
        summary,
        detail,
      },
      ...change.events,
    ],
  };
}

interface NewChangeInput {
  title: string;
  description: string;
  type: Change["type"];
  changeClass: ChangeClass;
  priority: Priority;
  product: string;
  productCode: string;
  component: string;
  componentCode: string;
  previousRevision: string;
  proposedRevision: string;
  reason: string;
  targetDate: string;
  sites: string[];
  submit: boolean;
  attachmentName?: string;
}

interface NewImpactInput {
  category: ImpactCategory;
  itemName: string;
  description: string;
  source: string;
  departmentId: DepartmentId;
  requiresAction: boolean;
  reviewerId?: string;
  origin?: Impact["origin"];
  confidence?: Impact["confidence"];
}

interface NewTaskInput {
  impactId: string;
  title: string;
  description: string;
  departmentId: DepartmentId;
  assigneeId?: string;
  priority: Priority;
  dueDate: string;
  evidenceRequired: boolean;
}

interface NewEvidenceInput {
  name: string;
  kind: Evidence["kind"];
  revision?: string;
  sizeLabel?: string;
}

interface Actions {
  signIn: (userId: string) => void;
  signOut: () => void;
  switchUser: (userId: string) => void;
  createChange: (input: NewChangeInput) => string;
  updateChange: (id: string, patch: Partial<Change>) => void;
  submitDraft: (id: string) => void;
  addImpact: (changeId: string, input: NewImpactInput) => void;
  setImpactStatus: (
    changeId: string,
    impactId: string,
    status: ImpactStatus,
    rationale?: string,
  ) => boolean;
  finalizeImpactAssessment: (changeId: string) => boolean;
  addTask: (changeId: string, input: NewTaskInput) => string;
  updateTask: (
    changeId: string,
    taskId: string,
    patch: Partial<ImplementationTask>,
    summary: string,
  ) => void;
  submitTask: (changeId: string, taskId: string, notes?: string) => boolean;
  reviewTask: (
    changeId: string,
    taskId: string,
    decision: "approve" | "changes",
    note: string,
  ) => boolean;
  addEvidence: (
    changeId: string,
    taskId: string,
    input: NewEvidenceInput,
  ) => void;
  addDocument: (
    changeId: string,
    input: NewEvidenceInput & { externalRef?: string },
  ) => void;
  requestSignoff: (changeId: string, departmentId: DepartmentId) => void;
  requestRelease: (changeId: string) => boolean;
  decideApproval: (
    changeId: string,
    approvalId: string,
    decision: "approved" | "rejected",
    note: string,
  ) => void;
  authorizeException: (
    changeId: string,
    gateKey: string,
    reason: string,
    scope: string,
  ) => void;
  markImplemented: (changeId: string) => void;
  closeChange: (changeId: string) => boolean;
  rejectChange: (changeId: string, note: string) => void;
  returnForRevision: (changeId: string, note: string) => void;
  setChangeStatus: (changeId: string, status: ChangeStatus) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toast: (title: string, description?: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  resetDemo: () => void;
  updatePolicy: (patch: Partial<Policy>) => void;
  inviteUser: (input: {
    name: string;
    email: string;
    role: Role;
    departmentId: DepartmentId;
  }) => void;
  updateUserRole: (userId: string, role: Role) => void;
}

export type DemoStore = DemoState & Actions;

export const useDemo = create<DemoStore>()(
  persist(
    (set, get) => {
      const actor = () => {
        const s = get();
        return findUser(s.users, s.currentUserId)!;
      };

      const pushNotification = (
        state: DemoState,
        input: Omit<Notification, "id" | "at" | "read">,
      ): Notification[] => [
        {
          ...input,
          id: uid("NTF"),
          at: nowIso(),
          read: false,
        },
        ...state.notifications,
      ];

      const mapChange = (id: string, fn: (c: Change) => Change) =>
        set((state) => ({
          changes: state.changes.map((c) => (c.id === id ? fn(c) : c)),
        }));

      return {
        ...createSeedState(),

        signIn: (userId) => set({ currentUserId: userId, signedOut: false }),
        signOut: () => set({ signedOut: true }),
        switchUser: (userId) => {
          set({ currentUserId: userId });
          const u = findUser(get().users, userId);
          if (u) {
            get().toast(
              `Signed in as ${u.name}`,
              `${u.title} · permissions applied`,
              "neutral",
            );
          }
        },

        createChange: (input) => {
          const me = actor();
          const state = get();
          const max = Math.max(
            ...state.changes.map((c) => Number(c.code.split("-")[1]) || 0),
          );
          const code = `EC-${max + 1}`;
          const owner =
            me.role === "change_manager" || me.role === "admin"
              ? me.id
              : state.users.find((u) => u.role === "change_manager")?.id ??
                me.id;
          const change: Change = {
            id: code,
            code,
            title: input.title,
            description: input.description,
            type: input.type,
            changeClass: input.changeClass,
            priority: input.priority,
            product: input.product,
            productCode: input.productCode,
            component: input.component,
            componentCode: input.componentCode,
            previousRevision: input.previousRevision,
            proposedRevision: input.proposedRevision,
            reason: input.reason,
            status: input.submit ? "impact_assessment" : "draft",
            ownerId: owner,
            initiatorId: me.id,
            createdAt: nowIso(),
            submittedAt: input.submit ? nowIso() : undefined,
            targetDate: input.targetDate,
            sites: input.sites,
            impacts: [],
            tasks: [],
            documents: input.attachmentName
              ? [
                  {
                    id: uid("DOC"),
                    name: input.attachmentName,
                    kind: "drawing",
                    uploadedById: me.id,
                    uploadedAt: nowIso(),
                    sizeLabel: "2.1 MB",
                  },
                ]
              : [],
            approvals: [],
            exceptions: [],
            events: [],
          };
          const created = log(
            change,
            "created",
            me.id,
            "Change request created",
            `${input.componentCode || input.component} · rev ${input.previousRevision || "—"} → ${input.proposedRevision || "—"}`,
          );
          const finalChange = input.submit
            ? log(
                created,
                "submitted",
                me.id,
                "Submitted for impact assessment",
              )
            : created;
          set((s) => ({
            changes: [finalChange, ...s.changes],
            notifications: input.submit
              ? pushNotification(s, {
                  recipientId: owner,
                  type: "review",
                  title: `${code} needs impact assessment`,
                  body: `${input.title} was submitted by ${me.name}.`,
                  changeId: code,
                  tone: "neutral",
                })
              : s.notifications,
          }));
          get().toast(
            input.submit ? "Change submitted" : "Draft saved",
            `${code} · ${input.title}`,
            "good",
          );
          return code;
        },

        updateChange: (id, patch) =>
          mapChange(id, (c) => ({ ...c, ...patch })),

        submitDraft: (id) => {
          const me = actor();
          mapChange(id, (c) =>
            log(
              {
                ...c,
                status: "impact_assessment",
                submittedAt: nowIso(),
              },
              "submitted",
              me.id,
              "Submitted for impact assessment",
            ),
          );
          get().toast("Change submitted", `${id} is ready for assessment`, "good");
        },

        addImpact: (changeId, input) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          if (!change) return;
          const prefix = change.code.replace("EC-", "");
          const nextNo =
            Math.max(
              0,
              ...change.impacts.map(
                (i) => Number(i.id.slice(-2)) || 0,
              ),
            ) + 1;
          const impact: Impact = {
            id: `IMP-${prefix}${String(nextNo).padStart(2, "0")}`,
            category: input.category,
            itemName: input.itemName,
            description: input.description,
            source: input.source,
            status: "proposed",
            departmentId: input.departmentId,
            reviewerId: input.reviewerId,
            requiresAction: input.requiresAction,
            origin: input.origin ?? "manual",
            confidence: input.confidence,
          };
          mapChange(changeId, (c) =>
            log(
              {
                ...c,
                impacts: [...c.impacts, impact],
                status:
                  ["released", "implementing", "implemented", "closed"].includes(
                    c.status,
                  )
                    ? "impact_validation"
                    : c.status,
              },
              "impact_added",
              me.id,
              `Impact added: ${input.itemName}`,
              input.source,
            ),
          );
          get().toast(
            "Impact added",
            `${impact.itemName} is now proposed for validation`,
            "neutral",
          );
        },

        setImpactStatus: (changeId, impactId, status, rationale) => {
          const me = actor();
          if (status === "rejected" && !rationale?.trim()) {
            get().toast(
              "Rationale required",
              "Rejecting an impact requires a recorded reason.",
              "warn",
            );
            return false;
          }
          const change = get().changes.find((c) => c.id === changeId);
          const impact = change?.impacts.find((i) => i.id === impactId);
          if (!change || !impact) return false;
          mapChange(changeId, (c) => {
            const next: Change = {
              ...c,
              impacts: c.impacts.map((i) =>
                i.id === impactId
                  ? {
                      ...i,
                      status,
                      rationale: rationale?.trim() || i.rationale,
                      reviewerId: me.id,
                    }
                  : i,
              ),
            };
            if (status === "confirmed") {
              return log(
                next,
                "impact_validated",
                me.id,
                `Impact confirmed: ${impact.itemName}`,
                rationale,
              );
            }
            if (status === "rejected") {
              return log(
                next,
                "impact_rejected",
                me.id,
                `Impact rejected: ${impact.itemName}`,
                rationale,
              );
            }
            if (status === "needs_info") {
              return log(
                next,
                "impact_reopened",
                me.id,
                `More information requested: ${impact.itemName}`,
                rationale,
              );
            }
            return next;
          });
          get().toast(
            status === "confirmed"
              ? "Impact confirmed"
              : status === "rejected"
                ? "Impact rejected"
                : "Assessment updated",
            impact.itemName,
            status === "confirmed" ? "good" : "neutral",
          );
          return true;
        },

        finalizeImpactAssessment: (changeId) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          if (!change) return false;
          if (change.impacts.length === 0) {
            get().toast(
              "Assessment is empty",
              "Record at least one impact before finalizing.",
              "warn",
            );
            return false;
          }
          const pending = change.impacts.filter((i) =>
            ["proposed", "under_review", "needs_info"].includes(i.status),
          );
          if (pending.length > 0) {
            get().toast(
              "Assessment incomplete",
              `${pending.length} impact${pending.length === 1 ? "" : "s"} still require validation.`,
              "warn",
            );
            return false;
          }
          mapChange(changeId, (c) => {
            const approval: Approval = {
              id: uid("APR"),
              changeId,
              type: "impact_validation",
              status: "approved",
              actorId: me.id,
              requestedById: c.ownerId,
              requestedAt: nowIso(),
              decidedAt: nowIso(),
              note: "Impact assessment validated",
            };
            return log(
              {
                ...c,
                status: "awaiting_implementation",
                approvals: [...c.approvals, approval],
              },
              "impact_validated",
              me.id,
              "Impact assessment finalized",
              `${c.impacts.filter((i) => i.status === "confirmed").length} confirmed impacts carried into implementation`,
            );
          });
          get().toast(
            "Impact assessment validated",
            "Implementation actions can now be assigned.",
            "good",
          );
          return true;
        },

        addTask: (changeId, input) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          if (!change) return "";
          const task: ImplementationTask = {
            id: uid("ACT"),
            changeId,
            impactId: input.impactId,
            title: input.title,
            description: input.description,
            departmentId: input.departmentId,
            assigneeId: input.assigneeId,
            reviewerId: change.ownerId,
            priority: input.priority,
            dueDate: input.dueDate,
            status: "not_started",
            evidenceRequired: input.evidenceRequired,
            evidence: [],
            createdAt: nowIso(),
            updatedAt: nowIso(),
          };
          mapChange(changeId, (c) =>
            log(
              { ...c, tasks: [...c.tasks, task] },
              "task_created",
              me.id,
              `Action created: ${input.title}`,
              input.assigneeId
                ? `Assigned to ${findUser(get().users, input.assigneeId)?.name ?? "team"}`
                : "No assignee yet",
            ),
          );
          if (input.assigneeId && input.assigneeId !== me.id) {
            set((s) => ({
              notifications: pushNotification(s, {
                recipientId: input.assigneeId!,
                type: "assignment",
                title: `New action on ${change.code}`,
                body: `${input.title} is due ${new Date(input.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`,
                changeId,
                tone: "neutral",
              }),
            }));
          }
          get().toast(
            "Action created",
            input.assigneeId ? "Assignee notified." : "Assign an owner to unblock readiness.",
            "good",
          );
          return task.id;
        },

        updateTask: (changeId, taskId, patch, summary) => {
          const me = actor();
          mapChange(changeId, (c) =>
            log(
              {
                ...c,
                tasks: c.tasks.map((t) =>
                  t.id === taskId
                    ? { ...t, ...patch, updatedAt: nowIso() }
                    : t,
                ),
              },
              "task_updated",
              me.id,
              summary,
            ),
          );
        },

        submitTask: (changeId, taskId, notes) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          const task = change?.tasks.find((t) => t.id === taskId);
          if (!change || !task) return false;
          if (task.evidenceRequired && task.evidence.length === 0) {
            get().toast(
              "Evidence required",
              "Attach the revised document or record before submitting for review.",
              "warn",
            );
            return false;
          }
          mapChange(changeId, (c) =>
            log(
              {
                ...c,
                tasks: c.tasks.map((t) =>
                  t.id === taskId
                    ? {
                        ...t,
                        status: "submitted" as TaskStatus,
                        submittedAt: nowIso(),
                        updatedAt: nowIso(),
                        completionNotes: notes?.trim() || t.completionNotes,
                      }
                    : t,
                ),
              },
              "task_submitted",
              me.id,
              `${task.id} submitted for review`,
              task.title,
            ),
          );
          set((s) => ({
            notifications: pushNotification(s, {
              recipientId: task.reviewerId ?? change.ownerId,
              type: "review",
              title: `Review requested on ${change.code}`,
              body: `${me.name} submitted “${task.title}” with ${task.evidence.length} evidence file${task.evidence.length === 1 ? "" : "s"}.`,
              changeId,
              tone: "neutral",
            }),
          }));
          get().toast(
            "Submitted for review",
            "The reviewer has been notified.",
            "good",
          );
          return true;
        },

        reviewTask: (changeId, taskId, decision, note) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          const task = change?.tasks.find((t) => t.id === taskId);
          if (!change || !task) return false;
          if (decision === "changes" && !note.trim()) {
            get().toast(
              "Explain the requested changes",
              "The assignee needs a reason before work is returned.",
              "warn",
            );
            return false;
          }
          const approved = decision === "approve";
          mapChange(changeId, (c) =>
            log(
              {
                ...c,
                tasks: c.tasks.map((t) =>
                  t.id === taskId
                    ? {
                        ...t,
                        status: (approved ? "approved" : "changes_requested") as TaskStatus,
                        reviewNote: note.trim() || t.reviewNote,
                        approvedAt: approved ? nowIso() : undefined,
                        updatedAt: nowIso(),
                      }
                    : t,
                ),
              },
              approved ? "task_approved" : "task_changes_requested",
              me.id,
              `${task.id} ${approved ? "approved" : "returned for changes"}`,
              note.trim() || task.title,
            ),
          );
          if (task.assigneeId && task.assigneeId !== me.id) {
            set((s) => ({
              notifications: pushNotification(s, {
                recipientId: task.assigneeId!,
                type: approved ? "decision" : "review",
                title: approved
                  ? `Action approved on ${change.code}`
                  : `Revision requested on ${change.code}`,
                body: `“${task.title}” was ${approved ? "approved" : "returned"} by ${me.name}.`,
                changeId,
                tone: approved ? "good" : "warn",
              }),
            }));
          }
          get().toast(
            approved ? "Action approved" : "Revision requested",
            task.title,
            approved ? "good" : "warn",
          );
          return true;
        },

        addEvidence: (changeId, taskId, input) => {
          const me = actor();
          const evidence: Evidence = {
            id: uid("EVD"),
            name: input.name,
            kind: input.kind,
            uploadedById: me.id,
            uploadedAt: nowIso(),
            sizeLabel: input.sizeLabel ?? "1.4 MB",
            revision: input.revision,
          };
          mapChange(changeId, (c) =>
            log(
              {
                ...c,
                tasks: c.tasks.map((t) =>
                  t.id === taskId
                    ? {
                        ...t,
                        evidence: [...t.evidence, evidence],
                        updatedAt: nowIso(),
                      }
                    : t,
                ),
              },
              "evidence_added",
              me.id,
              "Evidence attached",
              `${input.name} · ${taskId}`,
            ),
          );
          get().toast("Evidence attached", input.name, "good");
        },

        addDocument: (changeId, input) => {
          const me = actor();
          const doc: ChangeDocument = {
            id: uid("DOC"),
            name: input.name,
            kind: input.kind,
            revision: input.revision,
            externalRef: input.externalRef,
            uploadedById: me.id,
            uploadedAt: nowIso(),
            sizeLabel: input.sizeLabel ?? "1.9 MB",
          };
          mapChange(changeId, (c) =>
            log(
              { ...c, documents: [doc, ...c.documents] },
              "document_added",
              me.id,
              "Document added",
              input.name,
            ),
          );
          get().toast("Document added", input.name, "good");
        },

        requestSignoff: (changeId, departmentId) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          if (!change) return;
          if (
            change.approvals.some(
              (a) => a.type === "department_signoff" && a.departmentId === departmentId,
            )
          ) {
            get().toast(
              "Sign-off already requested",
              "That department already has a sign-off record.",
              "warn",
            );
            return;
          }
          const dept = seedDepartments.find((d) => d.id === departmentId);
          const approval: Approval = {
            id: uid("APR"),
            changeId,
            type: "department_signoff",
            departmentId,
            status: "pending",
            actorId: dept?.leadId ?? change.ownerId,
            requestedById: me.id,
            requestedAt: nowIso(),
          };
          mapChange(changeId, (c) =>
            log(
              { ...c, approvals: [...c.approvals, approval] },
              "approval_requested",
              me.id,
              `Sign-off requested: ${dept?.name ?? departmentId}`,
            ),
          );
          set((s) => ({
            notifications: pushNotification(s, {
              recipientId: approval.actorId,
              type: "review",
              title: `Sign-off requested on ${change.code}`,
              body: `${dept?.name} sign-off is required before readiness review.`,
              changeId,
              tone: "neutral",
            }),
          }));
          get().toast(
            "Sign-off requested",
            `${dept?.name ?? "Department"} notified.`,
            "neutral",
          );
        },

        requestRelease: (changeId) => {
          const me = actor();
          const state = get();
          const change = state.changes.find((c) => c.id === changeId);
          if (!change) return false;
          const readiness = computeReadiness(
            change,
            state.org.policy,
            state.departments,
          );
          if (readiness.state === "blocked") {
            get().toast(
              "Release blocked",
              `${readiness.mandatoryBlockers} mandatory condition${readiness.mandatoryBlockers === 1 ? "" : "s"} unresolved. Resolve or authorize an exception.`,
              "critical",
            );
            return false;
          }
          const approver = state.users.find(
            (u) => u.role === "change_manager" && u.id !== me.id,
          );
          const approverId = approver?.id ?? "u_jordan";
          const approval: Approval = {
            id: uid("APR"),
            changeId,
            type: "release",
            status: "pending",
            actorId: approverId,
            requestedById: me.id,
            requestedAt: nowIso(),
          };
          mapChange(changeId, (c) =>
            log(
              { ...c, status: "awaiting_release", approvals: [...c.approvals, approval] },
              "approval_requested",
              me.id,
              "Release approval requested",
              readiness.hasExceptions
                ? "Requested with an authorized readiness exception"
                : "All mandatory readiness gates satisfied",
            ),
          );
          set((s) => ({
            notifications: pushNotification(s, {
              recipientId: approverId,
              type: "decision",
              title: `Release approval requested: ${change.code}`,
              body: change.title,
              changeId,
              tone: "good",
            }),
          }));
          get().toast(
            "Release approval requested",
            "A separate release decision is required.",
            "good",
          );
          return true;
        },

        decideApproval: (changeId, approvalId, decision, note) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          const approval = change?.approvals.find((a) => a.id === approvalId);
          if (!change || !approval) return;
          const approved = decision === "approved";
          mapChange(changeId, (c) => {
            let next: Change = {
              ...c,
              approvals: c.approvals.map((a) =>
                a.id === approvalId
                  ? {
                      ...a,
                      status: decision,
                      actorId: me.id,
                      decidedAt: nowIso(),
                      note: note.trim() || a.note,
                    }
                  : a,
              ),
            };
            if (approval.type === "release") {
              next = {
                ...next,
                status: approved ? "released" : "under_readiness",
              };
              return log(
                next,
                approved ? "released" : "approval_rejected",
                me.id,
                approved
                  ? "Change released for implementation"
                  : "Release approval rejected",
                note.trim() || undefined,
              );
            }
            return log(
              next,
              approved ? "approval_approved" : "approval_rejected",
              me.id,
              `${approval.type === "department_signoff" ? "Department sign-off" : "Approval"} ${approved ? "approved" : "rejected"}`,
              note.trim() || undefined,
            );
          });
          set((s) => ({
            notifications: pushNotification(s, {
              recipientId: change.ownerId,
              type: "decision",
              title: `${approved ? "Approved" : "Rejected"}: ${change.code}`,
              body: `${me.name} ${approved ? "approved" : "rejected"} ${approval.type.replace("_", " ")}.`,
              changeId,
              tone: approved ? "good" : "critical",
            }),
          }));
          get().toast(
            approved ? "Decision recorded" : "Decision recorded",
            `${approval.type.replace("_", " ")} · ${approved ? "approved" : "rejected"}`,
            approved ? "good" : "warn",
          );
        },

        authorizeException: (changeId, gateKey, reason, scope) => {
          const me = actor();
          mapChange(changeId, (c) =>
            log(
              {
                ...c,
                exceptions: [
                  ...c.exceptions,
                  {
                    id: uid("EXC"),
                    changeId,
                    gateKey: gateKey as Change["exceptions"][number]["gateKey"],
                    reason,
                    scope,
                    authorizedById: me.id,
                    createdAt: nowIso(),
                  },
                ],
              },
              "exception_authorized",
              me.id,
              `Readiness exception authorized: ${gateKey.replace(/_/g, " ")}`,
              `${reason} · Scope: ${scope}`,
            ),
          );
          get().toast(
            "Exception authorized",
            "The exception, its scope, and your name are now permanently recorded.",
            "warn",
          );
        },

        markImplemented: (changeId) => {
          const me = actor();
          mapChange(changeId, (c) =>
            log(
              { ...c, status: "implemented" },
              "implemented",
              me.id,
              "Implementation verified",
              "All sites confirmed running the revised design",
            ),
          );
          get().toast("Implementation verified", `${changeId} is now implemented`, "good");
        },

        closeChange: (changeId) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          if (!change) return false;
          const open = change.tasks.filter(
            (t) => t.status !== "approved" && t.status !== "cancelled",
          );
          if (open.length > 0) {
            get().toast(
              "Cannot close yet",
              `${open.length} action${open.length === 1 ? "" : "s"} still open.`,
              "warn",
            );
            return false;
          }
          mapChange(changeId, (c) => {
            const approval: Approval = {
              id: uid("APR"),
              changeId,
              type: "closure",
              status: "approved",
              actorId: me.id,
              requestedById: me.id,
              requestedAt: nowIso(),
              decidedAt: nowIso(),
              note: "Change closed with preserved audit history",
            };
            return log(
              {
                ...c,
                status: "closed",
                closedAt: nowIso(),
                approvals: [...c.approvals, approval],
              },
              "closed",
              me.id,
              "Change closed",
              "All actions approved; audit history preserved",
            );
          });
          get().toast("Change closed", `${changeId} archived with full history`, "good");
          return true;
        },

        rejectChange: (changeId, note) => {
          const me = actor();
          const change = get().changes.find((c) => c.id === changeId);
          if (!change) return;
          mapChange(changeId, (c) =>
            log(
              {
                ...c,
                status: "rejected",
                decisionNote: note,
                tasks: c.tasks.map((t) =>
                  t.status === "approved" || t.status === "cancelled"
                    ? t
                    : { ...t, status: "cancelled" as TaskStatus },
                ),
              },
              "rejected",
              me.id,
              "Change rejected",
              note,
            ),
          );
          set((s) => ({
            notifications: pushNotification(s, {
              recipientId: change.initiatorId,
              type: "decision",
              title: `Change rejected: ${change.code}`,
              body: note,
              changeId,
              tone: "critical",
            }),
          }));
          get().toast("Change rejected", "Dependent actions cancelled; rationale recorded.", "warn");
        },

        returnForRevision: (changeId, note) => {
          const me = actor();
          mapChange(changeId, (c) =>
            log(
              {
                ...c,
                status: "draft",
                decisionNote: note,
              },
              "returned",
              me.id,
              "Change returned for revision",
              note,
            ),
          );
          get().toast("Returned for revision", "The initiator has been notified.", "warn");
        },

        setChangeStatus: (changeId, status) => {
          const me = actor();
          mapChange(changeId, (c) =>
            log({ ...c, status }, "task_updated", me.id, `Status set to ${status}`),
          );
        },

        markNotificationRead: (id) =>
          set((s) => ({
            notifications: s.notifications.map((n) =>
              n.id === id ? { ...n, read: true } : n,
            ),
          })),

        markAllNotificationsRead: () =>
          set((s) => ({
            notifications: s.notifications.map((n) =>
              n.recipientId === s.currentUserId ? { ...n, read: true } : n,
            ),
          })),

        toast: (title, description, tone = "neutral") => {
          const toast: Toast = {
            id: uid("TOAST"),
            title,
            description,
            tone,
          };
          set((s) => ({ toasts: [...s.toasts, toast] }));
        },

        dismissToast: (id) =>
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

        resetDemo: () =>
          set({
            ...createSeedState(),
            currentUserId: get().currentUserId,
            signedOut: false,
          }),

        updatePolicy: (patch) => {
          set((s) => ({
            org: { ...s.org, policy: { ...s.org.policy, ...patch } },
          }));
          get().toast(
            "Readiness policy updated",
            "The change readiness calculation now uses the new rules.",
            "good",
          );
        },

        inviteUser: (input) => {
          const user: User = {
            id: uid("USR"),
            name: input.name,
            email: input.email,
            title: input.role.replace(/_/g, " "),
            role: input.role,
            departmentId: input.departmentId,
            initials: initialsOf(input.name),
            tone: "#4b5563",
          };
          set((s) => ({ users: [...s.users, user] }));
          get().toast("Invitation sent", `${input.email} added to the workspace`, "good");
        },

        updateUserRole: (userId, role) => {
          set((s) => ({
            users: s.users.map((u) => (u.id === userId ? { ...u, role } : u)),
          }));
          get().toast("Role updated", "Permissions applied immediately.", "good");
        },
      };
    },
    {
      name: "throughline-demo-v4",
      version: 4,
      partialize: (state) => ({
        org: state.org,
        users: state.users,
        departments: state.departments,
        changes: state.changes,
        notifications: state.notifications,
        currentUserId: state.currentUserId,
        signedOut: state.signedOut,
      }),
    },
  ),
);

export function useCurrentUser(): User {
  return useDemo((s) => s.users.find((u) => u.id === s.currentUserId)!);
}

export function useReadiness(change: Change | undefined): Readiness | null {
  const policy = useDemo((s) => s.org.policy);
  const departments = useDemo((s) => s.departments);
  if (!change) return null;
  return computeReadiness(change, policy, departments);
}

export function useChange(code: string | undefined): Change | undefined {
  return useDemo((s) => s.changes.find((c) => c.id === code));
}

export function useUser(id: string | undefined): User | undefined {
  return useDemo((s) => s.users.find((u) => u.id === id));
}

export function useDepartment(id: string | undefined) {
  return useDemo((s) => s.departments.find((d) => d.id === id));
}

export function canManageWorkflow(user: User): boolean {
  return user.role === "change_manager" || user.role === "admin";
}

export function canCompleteTask(user: User, task: ImplementationTask): boolean {
  return task.assigneeId === user.id || canManageWorkflow(user);
}

export function canReviewTask(user: User, task: ImplementationTask): boolean {
  return task.reviewerId === user.id || canManageWorkflow(user);
}

export function canValidateImpact(
  user: User,
  impact: Impact,
  change: Change,
): boolean {
  if (canManageWorkflow(user)) return true;
  return impact.departmentId === user.departmentId && change.status !== "closed";
}
