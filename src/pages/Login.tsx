import { useState } from "react";
import { ArrowRight, Check, ShieldCheck, Sparkles } from "lucide-react";
import { useDemo } from "../lib/store";
import { ROLE_LABEL } from "../lib/types";
import { Avatar, Button, Input } from "../components/ui";

function LogoMark() {
  return (
    <img
      src="/ks-mark.png"
      alt="Kestrel Dynamics"
      style={{ height: 36, width: 36 }}
      className="block flex-none object-contain"
      draggable={false}
    />
  );
}

export function LoginPage() {
  const users = useDemo((s) => s.users);
  const signIn = useDemo((s) => s.signIn);
  const currentUserId = useDemo((s) => s.currentUserId);
  const [email, setEmail] = useState(
    users.find((u) => u.id === currentUserId)?.email ?? "maya.okafor@kestreldynamics.com",
  );
  const [password, setPassword] = useState("throughline-demo");

  const personas = [
    "u_maya",
    "u_priya",
    "u_marcus",
    "u_jordan",
  ]
    .map((id) => users.find((u) => u.id === id))
    .filter(Boolean);

  return (
    <div className="flex min-h-screen flex-col bg-paper lg:flex-row">
      <section className="grid-paper relative flex min-h-[420px] flex-1 flex-col overflow-hidden px-7 py-7 lg:px-12 lg:py-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(81,69,229,0.24),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_100%,rgba(139,123,255,0.09),transparent_50%)]" />
        <div className="relative z-10 flex flex-1 flex-col">
          <div className="flex items-center gap-2">
            <LogoMark />
            <div className="leading-none">
              <div className="text-title font-semibold tracking-[-0.035em]">
                Throughline
              </div>
              <div className="mt-1 text-micro font-semibold uppercase tracking-[0.16em] text-ink-3">
                Engineering change coordination
              </div>
            </div>
          </div>

          <div className="my-auto max-w-[560px] py-12">
            <div className="mb-4 flex items-center gap-2 text-meta font-semibold uppercase tracking-[0.14em] text-accent-ink">
              <span className="h-px w-5 bg-accent" />
              Engineering change control
            </div>
            <h1 className="text-hero font-semibold text-ink">
              Affected items,
              <br />
              dispositions, effectivity.
            </h1>
            <p className="mt-5 max-w-[460px] text-body leading-relaxed text-ink-2">
              Record the change, validate every affected item, assign
              implementation actions, and authorize release against a traceable
              audit trail.
            </p>

            <div className="mt-8 max-w-[420px] overflow-hidden rounded-[8px] border border-line-strong bg-surface shadow-pop">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <div>
                  <div className="id">EC-2418</div>
                  <div className="mt-1 text-dense font-medium">
                    Bracket thickness 5 mm → 7 mm
                  </div>
                </div>
                <span className="chip bg-blocked-soft text-blocked">
                  <span className="chip-dot bg-blocked" />
                  2 blockers
                </span>
              </div>
              <div className="space-y-2 px-4 py-3 text-dense">
                {[
                  { label: "Impact assessment validated", done: true },
                  { label: "Quality CMM program approved", done: true },
                  { label: "Supplier PPAP action created", done: false },
                  { label: "Production sign-off recorded", done: false },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-2.5">
                    <span
                      className={
                        row.done
                          ? "flex size-[15px] items-center justify-center rounded-full bg-ready-soft text-ready"
                          : "flex size-[15px] items-center justify-center rounded-full bg-blocked-soft text-blocked"
                      }
                    >
                      {row.done ? (
                        <Check size={9} strokeWidth={3} />
                      ) : (
                        <span className="size-[5px] rounded-full bg-blocked" />
                      )}
                    </span>
                    <span
                      className={
                        row.done ? "text-ink-2" : "font-medium text-ink"
                      }
                    >
                      {row.label}
                    </span>
                    <span className="ml-auto font-mono text-micro text-ink-3">
                      {row.done ? "clear" : "open"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 border-t border-line bg-blocked-soft/40 px-4 py-2.5 text-meta text-blocked">
                <ShieldCheck size={12} />
                Release is blocked until every mandatory gate is clear.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-meta text-ink-3">
            <span>Built for change managers and manufacturing engineers</span>
            <span className="hidden h-3 w-px bg-line-strong sm:block" />
            <span className="flex items-center gap-1">
              <Sparkles size={10} /> Release requires named authorization
            </span>
          </div>
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center border-t border-line bg-surface px-6 py-10 lg:max-w-[520px] lg:border-l lg:border-t-0">
        <div className="w-full max-w-[340px]">
          <div className="text-meta font-semibold uppercase tracking-[0.13em] text-ink-3">
            Kestrel Dynamics · Change control
          </div>
          <h2 className="mt-2 text-page font-semibold">
            Sign in
          </h2>
          <p className="mt-1 text-body text-ink-3">
            Continue to engineering change control.
          </p>

          <form
            className="mt-6 space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              signIn(email === "maya.okafor@kestreldynamics.com" ? "u_maya" : currentUserId);
            }}
          >
            <div>
              <label className="field-label" htmlFor="email">
                Work email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="field-label mb-0" htmlFor="password">
                  Password
                </label>
                <span className="text-meta text-ink-3">Demo only</span>
              </div>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>
            <Button type="submit" variant="primary" className="w-full" size="lg">
              Continue
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-micro uppercase tracking-[0.11em] text-ink-3">
            <span className="h-px flex-1 bg-line" />
            or explore as
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="space-y-1.5">
            {personas.map((u) =>
              u ? (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => signIn(u.id)}
                  className="group flex w-full items-center gap-2.5 rounded-[8px] border border-line px-2.5 py-2 text-left transition-colors hover:border-line-strong hover:bg-raised"
                >
                  <Avatar user={u} size={28} />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-dense font-semibold">
                      {u.name}
                    </span>
                    <span className="block truncate text-micro text-ink-3">
                      {ROLE_LABEL[u.role]}
                    </span>
                  </span>
                  <ArrowRight
                    size={13}
                    className="text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
                  />
                </button>
              ) : null,
            )}
          </div>

          <p className="mt-6 text-meta leading-relaxed text-ink-3">
            Prototype environment · demo data only. Signed-in activity is stored
            locally in this browser and can be reset from Organization settings.
          </p>
        </div>
      </section>
    </div>
  );
}
