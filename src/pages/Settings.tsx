import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Building2,
  ChevronRight,
  Plus,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useCurrentUser, useDemo } from "../lib/store";
import { ROLE_LABEL, type DepartmentId, type Role } from "../lib/types";
import { cn, initialsOf } from "../lib/utils";
import { DeptTag, PageHeader } from "../components/pieces";
import {
  Avatar,
  Button,
  Callout,
  Chip,
  Field,
  Input,
  Modal,
  Panel,
  PanelHead,
  Select,
  Switch,
} from "../components/ui";

export function SettingsPage({ section = "org" }: { section?: "org" | "people" | "policy" }) {
  const location = useLocation();
  const nav = useNavigate();
  const active =
    section === "people" || location.pathname.endsWith("/people")
      ? "people"
      : section === "policy" || location.pathname.endsWith("/policy")
        ? "policy"
        : "org";

  const tabs = [
    { key: "org", label: "Organization", icon: <Building2 size={13} />, to: "/settings" },
    { key: "people", label: "People & roles", icon: <Users size={13} />, to: "/settings/people" },
    { key: "policy", label: "Release policy", icon: <ShieldCheck size={13} />, to: "/settings/policy" },
  ] as const;

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Workspace"
        title="Settings"
        description="Organization, roles, and the release gate applied to every change. Policy changes take effect in the readiness calculation immediately."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <Panel className="h-fit p-2">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => nav(t.to)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-[6px] px-3 py-2.5 text-left text-body transition-colors",
                active === t.key ? "bg-sunken font-semibold text-ink" : "text-ink-2 hover:bg-raised hover:text-ink",
              )}
            >
              <span className={active === t.key ? "text-ink" : "text-ink-3"}>{t.icon}</span>
              <span className="flex-1">{t.label}</span>
              <ChevronRight size={13} className="text-ink-3" />
            </button>
          ))}
        </Panel>

        <div className="min-w-0">
          {active === "org" && <OrgSettings />}
          {active === "people" && <PeopleSettings />}
          {active === "policy" && <PolicySettings />}
        </div>
      </div>
    </div>
  );
}

function OrgSettings() {
  const org = useDemo((s) => s.org);
  const reset = useDemo((s) => s.resetDemo);
  const user = useCurrentUser();
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHead title="Organization" caption="Workspace identity used across the demo." />
        <div className="grid gap-4 px-4 py-4 md:grid-cols-2">
          <Field label="Organization name">
            <Input value={org.name} readOnly className="bg-raised text-ink-2" />
          </Field>
          <Field label="Workspace descriptor">
            <Input value={org.descriptor} readOnly className="bg-raised text-ink-2" />
          </Field>
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Production sites" caption="Sites affected by engineering changes." />
        <div className="divide-y divide-line/70">
          {org.sites.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-10 items-center justify-center rounded-[6px] border border-line bg-raised font-mono text-meta text-ink-2">
                  {s.code}
                </span>
                <div>
                  <div className="text-body font-medium">{s.name}</div>
                  <div className="text-meta text-ink-3">{s.country}</div>
                </div>
              </div>
              <Chip tone="neutral">Active</Chip>
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <PanelHead title="Demo controls" caption="Reset local prototype data to the seeded scenario." />
        <div className="px-4 py-4">
          <Callout tone="neutral" title="Local prototype" className="mb-4">
            Changes are stored in this browser only (localStorage). Reset restores the seeded Kestrel Dynamics scenario and keeps you signed in as {user.name}.
          </Callout>
          <Button variant="default" onClick={() => setConfirm(true)}>
            <RotateCcw size={13} />
            Reset demo data
          </Button>
        </div>
      </Panel>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Reset demo data?"
        description="This restores the original seeded changes, actions, approvals, and notifications. Your current local edits will be lost."
        footer={
          <>
            <Button variant="default" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => { reset(); setConfirm(false); }}>Reset demo</Button>
          </>
        }
      >
        <div className="text-dense leading-relaxed text-ink-2">
          The demo will return to the EC-2418 bracket scenario, including its readiness blockers and pending approvals.
        </div>
      </Modal>
    </div>
  );
}

function PeopleSettings() {
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const updateRole = useDemo((s) => s.updateUserRole);
  const invite = useDemo((s) => s.inviteUser);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("engineer");
  const [departmentId, setDepartmentId] = useState<DepartmentId>("dept_eng");

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHead
          title="People & roles"
          caption="Demo personas. Switching roles changes what a user can approve, review, or update."
          action={<Button variant="primary" size="sm" onClick={() => setOpen(true)}><Plus size={12} />Invite person</Button>}
        />
        <div className="overflow-x-auto">
          <table className="table-wrap">
            <thead>
              <tr>
                <th>Person</th>
                <th>Department</th>
                <th>Role</th>
                <th>Access</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const dept = departments.find((d) => d.id === u.departmentId);
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <Avatar user={u} size={28} />
                        <div className="min-w-0">
                          <div className="truncate text-body font-medium">{u.name}</div>
                          <div className="truncate text-meta text-ink-3">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><DeptTag department={dept} /></td>
                    <td>
                      <Select
                        value={u.role}
                        onChange={(e) => updateRole(u.id, e.target.value as Role)}
                        className="h-[32px] w-[190px] text-dense"
                        aria-label={`Role for ${u.name}`}
                      >
                        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                          <option key={r} value={r}>{ROLE_LABEL[r]}</option>
                        ))}
                      </Select>
                    </td>
                    <td className="text-dense text-ink-3">
                      {u.role === "admin" || u.role === "change_manager" ? "Can manage workflow" : u.role === "quality" ? "Can validate / review" : "Can own actions"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Invite a person"
        description="Adds a demo user to the workspace. No email is actually sent."
        footer={
          <>
            <Button variant="default" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!name.trim() || !email.trim()}
              onClick={() => {
                invite({ name: name.trim(), email: email.trim(), role, departmentId });
                setOpen(false);
                setName(""); setEmail(""); setRole("engineer"); setDepartmentId("dept_eng");
              }}
            >
              Add person
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Full name" required><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" /></Field>
          <Field label="Email" required><Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="alex.morgan@kestreldynamics.com" type="email" /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Role">
              <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </Select>
            </Field>
            <Field label="Department">
              <Select value={departmentId} onChange={(e) => setDepartmentId(e.target.value as DepartmentId)}>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function PolicySettings() {
  const policy = useDemo((s) => s.org.policy);
  const updatePolicy = useDemo((s) => s.updatePolicy);
  const reset = useDemo((s) => s.resetDemo);

  return (
    <div className="space-y-4">
      <Panel>
        <PanelHead
          title="Release policy"
          caption="These rules define the release gate. They are enforced by the readiness calculator, not by manual checkboxes."
        />
        <div className="divide-y divide-line/70 px-4">
          <Switch
            checked={policy.requireImpactValidation}
            onChange={(v) => updatePolicy({ requireImpactValidation: v })}
            label="Require impact validation"
            description="Every identified impact must be confirmed or rejected with rationale before downstream work is considered complete."
          />
          <Switch
            checked={policy.requireEvidence}
            onChange={(v) => updatePolicy({ requireEvidence: v })}
            label="Require evidence for actions"
            description="Actions cannot be submitted as complete without attached evidence (drawing, procedure, inspection record, or confirmation)."
          />
          <Switch
            checked={policy.requireDepartmentSignoff}
            onChange={(v) => updatePolicy({ requireDepartmentSignoff: v })}
            label="Require department sign-off"
            description="Every affected department must explicitly sign off before a change can be release-approved."
          />
          <Switch
            checked={policy.overdueBlocksRelease}
            onChange={(v) => updatePolicy({ overdueBlocksRelease: v })}
            label="Overdue actions block release"
            description="When on, overdue mandatory actions fail the readiness gate. When off, they are flagged as risk but do not block release."
          />
          <Switch
            checked={policy.allowExceptions}
            onChange={(v) => updatePolicy({ allowExceptions: v })}
            label="Allow authorized exceptions"
            description="A change manager may waive a failed gate with a recorded reason, scope, and identity. The waiver is permanent in the audit trail."
          />
        </div>
      </Panel>

      <Panel className="p-4">
        <div className="kicker mb-2">How readiness is calculated</div>
        <ul className="space-y-2 text-dense leading-relaxed text-ink-2">
          <li className="flex gap-2"><span className="mt-[5px] size-[5px] flex-none rounded-full bg-ink-3" />Readiness is based on gate rules, not a percentage of actions completed.</li>
          <li className="flex gap-2"><span className="mt-[5px] size-[5px] flex-none rounded-full bg-ink-3" />A missing impact record is treated as unknown, never as “no impact.”</li>
          <li className="flex gap-2"><span className="mt-[5px] size-[5px] flex-none rounded-full bg-ink-3" />Submitted work is not approved work. Approval is a separate reviewer decision.</li>
          <li className="flex gap-2"><span className="mt-[5px] size-[5px] flex-none rounded-full bg-ink-3" />Release authorization is separate from readiness and requires an explicit decision.</li>
        </ul>
        <div className="mt-4">
          <Button variant="default" size="sm" onClick={() => { reset(); }}>
            <RotateCcw size={12} />
            Reset policy to defaults
          </Button>
        </div>
      </Panel>
    </div>
  );
}
