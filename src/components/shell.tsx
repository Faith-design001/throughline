import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  FolderClock,
  Inbox,
  Layers,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useCurrentUser, useDemo } from "../lib/store";
import { computeReadiness } from "../lib/readiness";
import { cn, plural, timeAgo } from "../lib/utils";
import { ROLE_LABEL } from "../lib/types";
import { ITEMS } from "../lib/items";
import { Avatar, Button, IconButton } from "./ui";

function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <img
      src="/ks-mark.png"
      alt="Kestrel Dynamics"
      style={{ height: size, width: size }}
      className="block flex-none object-contain"
      draggable={false}
    />
  );
}

function useOutside<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);
  return ref;
}

const TOP_NAV = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/changes", label: "Engineering Changes" },
  { to: "/impact", label: "Dependencies" },
  { to: "/tasks", label: "Actions" },
  { to: "/components", label: "Items" },
  { to: "/readiness", label: "Reviews" },
];

export function AppShell() {
  const user = useCurrentUser();
  const changes = useDemo((s) => s.changes);
  const notifications = useDemo((s) => s.notifications);
  const org = useDemo((s) => s.org);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const location = useLocation();

  const myUnread = notifications.filter(
    (n) => n.recipientId === user.id && !n.read,
  ).length;

  const myTasks = changes.reduce(
    (n, c) =>
      n +
      c.tasks.filter(
        (t) =>
          (t.assigneeId === user.id || t.reviewerId === user.id) &&
          [
            "not_started",
            "in_progress",
            "blocked",
            "submitted",
            "changes_requested",
          ].includes(t.status),
      ).length,
    0,
  );
  const myApprovals = changes.reduce(
    (n, c) =>
      n +
      c.approvals.filter(
        (a) => a.status === "pending" && a.actorId === user.id,
      ).length,
    0,
  );

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-screen bg-paper">
      {mobileOpen && (
        <div
          className="overlay-in fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[243px] flex-col border-r border-line-strong bg-surface transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          mobileOpen ? "translate-x-0 shadow-pop" : "-translate-x-full",
        )}
      >
        <div className="flex h-[68px] items-center justify-between px-5 pt-3 lg:px-[29px]">
          <NavLink to="/" className="flex items-center gap-5">
            <LogoMark size={34} />
            <span className="text-[20px] font-semibold tracking-[-0.035em]">
              Throughline
            </span>
          </NavLink>
          <IconButton
            label="Close menu"
            className="lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <X size={15} />
          </IconButton>
        </div>

        <div className="mt-2 flex-1 overflow-y-auto px-4 pb-4 lg:px-[45px]">
          <div className="lg:hidden">
            <SectionLabel>Workspace</SectionLabel>
            {TOP_NAV.map((item) => (
              <NavItem
                key={item.to}
                to={item.to}
                end={item.end}
                icon={<Layers size={13} />}
                label={item.label}
              />
            ))}
          </div>

          <div className="mt-3 lg:mb-[11px] lg:mt-[9px]">
            <SectionLabel>Personal</SectionLabel>
          </div>
          <NavItem
            to="/approvals"
            icon={<Check size={14} />}
            label="Approvals"
            title={plural(myApprovals, "pending decision")}
          />
          <NavItem
            to="/my-tasks"
            icon={<Inbox size={14} />}
            label="My actions"
            title={plural(myTasks, "open action")}
          />
          <NavItem
            to="/history"
            icon={<FolderClock size={14} />}
            label="Change history"
          />

          <div className="mt-5 lg:mb-[5px] lg:mt-[45px]">
            <SectionLabel>Administration</SectionLabel>
          </div>
          <NavItem
            to="/settings"
            icon={<Settings2 size={14} />}
            label="Settings"
          />
        </div>

        <div className="mt-auto border-t border-line-soft px-4 py-3">
          <NavLink
            to="/settings"
            className="group flex items-center gap-2.5 rounded-[6px] px-1.5 py-2 transition-colors hover:bg-white/[0.04]"
          >
            <span className="flex size-7 flex-none items-center justify-center rounded-[5px] border border-accent-line bg-accent-soft text-micro font-semibold tracking-wider text-accent-ink">
              KD
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-dense font-semibold">
                {org.name}
              </span>
              <span className="block truncate text-micro text-ink-3">
                Enterprise workspace
              </span>
            </span>
            <Settings2
              size={12}
              className="flex-none text-ink-3 transition-colors group-hover:text-ink-2"
            />
          </NavLink>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          onMenu={() => setMobileOpen(true)}
          onSearch={() => setPaletteOpen(true)}
          unread={myUnread}
        />
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1480px] px-4 pb-5 pt-5 md:px-5">
            <PageBar />
            <Outlet />
          </div>
        </main>
      </div>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="px-2 pb-1.5 pt-1 text-micro font-semibold uppercase tracking-[0.14em] text-ink-3">
      {children}
    </div>
  );
}

function NavItem({
  to,
  icon,
  label,
  title,
  end,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  title?: string;
  end?: boolean;
}) {
  return (
    <NavLink to={to} end={end} className="block">
      {({ isActive }) => (
        <span className="nav-item !h-[34px] !gap-3 !text-[13px]" data-active={isActive} title={title}>
          <span
            className={cn("flex-none", isActive ? "text-ink" : "text-ink-3")}
          >
            {icon}
          </span>
          <span className="min-w-0 flex-1 truncate">{label}</span>
        </span>
      )}
    </NavLink>
  );
}

function Topbar({
  onMenu,
  onSearch,
  unread,
}: {
  onMenu: () => void;
  onSearch: () => void;
  unread: number;
}) {
  return (
    <header className="sticky top-0 z-30 flex-none border-b border-line-strong bg-surface">
      <div className="flex h-[68px] items-center gap-1 px-4 pt-3 md:px-5">
        <button
          type="button"
          className="icon-btn lg:hidden"
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>
        <NavLink to="/" className="mr-2 flex items-center gap-2 lg:hidden">
          <LogoMark size={26} />
          <span className="text-title font-semibold tracking-[-0.03em]">
            Throughline
          </span>
        </NavLink>

        <nav className="hidden h-full items-center gap-0.5 lg:flex">
          {TOP_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "relative flex h-full items-center px-3 text-body font-medium text-ink-3 transition-colors hover:text-ink",
                  isActive &&
                    "font-semibold text-ink after:absolute after:inset-x-2 after:bottom-0 after:h-[2px] after:rounded-t-[2px] after:bg-accent",
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <IconButton label="Search workspace" onClick={onSearch}>
            <Search size={16} />
          </IconButton>
          <NotificationBell unread={unread} />
          <span className="mx-1 hidden h-4 w-px bg-line-strong sm:block" />
          <PersonaMenu />
        </div>
      </div>
    </header>
  );
}

function PageBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const crumbs = useMemo(() => {
    const path = location.pathname;
    if (path === "/") return ["Overview", "Workspace"];
    if (path.startsWith("/changes/new"))
      return ["Workspace", "Engineering changes", "New change"];
    if (path.startsWith("/changes/"))
      return ["Workspace", "Engineering changes", "Change record"];
    if (path.startsWith("/changes"))
      return ["Workspace", "Engineering changes"];
    if (path.startsWith("/components/"))
      return ["Workspace", "Item master", "Item record"];
    if (path.startsWith("/components")) return ["Workspace", "Item master"];
    if (path.startsWith("/impact")) return ["Workspace", "Dependencies"];
    if (path.startsWith("/tasks")) return ["Workspace", "Actions"];
    if (path.startsWith("/my-tasks")) return ["Personal", "My actions"];
    if (path.startsWith("/readiness"))
      return ["Workspace", "Readiness review"];
    if (path.startsWith("/approvals")) return ["Personal", "Approvals"];
    if (path.startsWith("/history")) return ["Personal", "Change history"];
    if (path.startsWith("/settings")) return ["Organization", "Settings"];
    return ["Throughline"];
  }, [location.pathname]);

  return (
    <div className="mb-[21px] flex h-[34px] items-center gap-3">
      <div className="hidden min-w-0 items-center gap-1.5 text-dense text-ink-3 sm:flex">
        {crumbs.map((c, i) => (
          <span key={`${c}-${i}`} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight size={11} className="text-ink-4" />}
            <span className={i === crumbs.length - 1 ? "text-ink" : ""}>
              {c}
            </span>
          </span>
        ))}
      </div>
      <div className="ml-auto flex flex-none items-center gap-2">
        <PeriodMenu />
        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate("/changes/new")}
          className="!h-[34px] !px-3"
        >
          <span className="hidden sm:inline">Create change request</span>
          <span className="sm:hidden">New change</span>
          <Plus size={14} />
        </Button>
      </div>
    </div>
  );
}

function PeriodMenu() {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState("Today");
  const ref = useOutside<HTMLDivElement>(() => setOpen(false));
  const today = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-[34px] items-center gap-2 rounded-sm border border-line-strong bg-surface px-2.5 text-dense text-ink-2 transition-colors hover:border-[#5a5a6a] hover:bg-raised"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <CalendarDays size={13} className="text-ink-3" />
        <span className="hidden sm:inline">{today}</span>
        <span className="sm:hidden">{period}</span>
        <ChevronDown size={12} className="text-ink-3" />
      </button>
      {open && (
        <div
          className="absolute right-0 top-[39px] z-40 w-[176px] overflow-hidden rounded-lg border border-line bg-surface p-1 shadow-pop"
          role="menu"
        >
          {["Today", "This week", "This month", "This quarter"].map((p) => (
            <button
              key={p}
              type="button"
              role="menuitem"
              onClick={() => {
                setPeriod(p);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-dense text-ink-2 hover:bg-raised",
                period === p && "text-ink",
              )}
            >
              {p}
              {period === p && <Check size={12} className="text-accent-ink" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NotificationBell({ unread }: { unread: number }) {
  const [open, setOpen] = useState(false);
  const user = useCurrentUser();
  const notifications = useDemo((s) => s.notifications);
  const markAll = useDemo((s) => s.markAllNotificationsRead);
  const markOne = useDemo((s) => s.markNotificationRead);
  const navigate = useNavigate();
  const ref = useOutside<HTMLDivElement>(() => setOpen(false));
  const mine = notifications.filter((n) => n.recipientId === user.id);

  const toneDot = (tone: string) =>
    tone === "critical"
      ? "bg-blocked"
      : tone === "warn"
        ? "bg-risk"
        : tone === "good"
          ? "bg-ready"
          : "bg-ink-3";

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="icon-btn relative"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute right-[5px] top-[4px] flex size-[13px] items-center justify-center rounded-full bg-accent text-micro font-semibold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-[38px] w-[380px] overflow-hidden rounded-[10px] border border-line bg-surface shadow-pop">
          <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
            <div className="text-dense font-semibold">Notifications</div>
            <button
              type="button"
              onClick={markAll}
              className="text-meta font-medium text-ink-2 hover:text-accent-ink"
            >
              Mark all read
            </button>
          </div>
          <div className="scroll-thin max-h-[420px] overflow-y-auto">
            {mine.length === 0 && (
              <div className="px-4 py-10 text-center text-dense text-ink-3">
                Nothing new. You’re caught up.
              </div>
            )}
            {mine.slice(0, 8).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  markOne(n.id);
                  setOpen(false);
                  if (n.changeId) navigate(`/changes/${n.changeId}`);
                }}
                className={cn(
                  "flex w-full gap-2.5 border-b border-line/70 px-3.5 py-3 text-left transition-colors last:border-0 hover:bg-raised",
                  !n.read && "bg-raised/50",
                )}
              >
                <span
                  className={cn(
                    "mt-[5px] size-[6px] flex-none rounded-full",
                    n.read ? "bg-line-strong" : toneDot(n.tone),
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-dense font-semibold leading-snug">
                      {n.title}
                    </span>
                    <span className="flex-none text-micro text-ink-3">
                      {timeAgo(n.at)}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-meta leading-relaxed text-ink-3">
                    {n.body}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PersonaMenu() {
  const user = useCurrentUser();
  const users = useDemo((s) => s.users);
  const switchUser = useDemo((s) => s.switchUser);
  const signOut = useDemo((s) => s.signOut);
  const [open, setOpen] = useState(false);
  const ref = useOutside<HTMLDivElement>(() => setOpen(false));

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-sm py-1 pl-1 pr-1.5 transition-colors hover:bg-white/[0.05]"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <Avatar user={user} size={24} />
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-[110px] truncate text-dense font-semibold">
            {user.name.split(" ")[0]}
          </span>
        </span>
        <ChevronDown size={12} className="text-ink-3" />
      </button>
      {open && (
        <div
          className="absolute right-0 top-[40px] w-[302px] overflow-hidden rounded-[10px] border border-line bg-surface shadow-pop"
          role="menu"
        >
          <div className="border-b border-line px-3.5 py-2.5">
            <div className="kicker">Switch role</div>
            <p className="mt-1 text-meta leading-relaxed text-ink-3">
              Permissions, ownership, and approvals follow the selected role.
            </p>
          </div>
          <div className="max-h-[320px] overflow-y-auto p-1.5">
            {users.map((u) => (
              <button
                key={u.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  switchUser(u.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-[6px] px-2 py-2 text-left hover:bg-raised",
                  u.id === user.id && "bg-raised",
                )}
              >
                <Avatar user={u} size={24} />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-dense font-medium">
                    {u.name}
                  </span>
                  <span className="block truncate text-micro text-ink-3">
                    {ROLE_LABEL[u.role]}
                  </span>
                </span>
                {u.id === user.id && <Check size={12} className="text-ready" />}
              </button>
            ))}
          </div>
          <div className="border-t border-line p-1.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                signOut();
              }}
              className="flex w-full items-center gap-2.5 rounded-[6px] px-2 py-2 text-dense text-ink-2 hover:bg-raised"
            >
              <LogOut size={13} />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const changes = useDemo((s) => s.changes);
  const departments = useDemo((s) => s.departments);
  const users = useDemo((s) => s.users);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedChanges = changes
    .filter(
      (c) =>
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.componentCode.toLowerCase().includes(q) ||
        c.component.toLowerCase().includes(q) ||
        c.product.toLowerCase().includes(q),
    )
    .slice(0, 5);
  const matchedUsers = users
    .filter(
      (u) =>
        q &&
        (u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)),
    )
    .slice(0, 2);
  const matchedItems = ITEMS.filter(
    (i) =>
      !q ||
      i.code.toLowerCase().includes(q) ||
      i.name.toLowerCase().includes(q) ||
      i.productCode.toLowerCase().includes(q),
  ).slice(0, 4);
  const pages = [
    { label: "Dashboard", to: "/" },
    { label: "Engineering changes", to: "/changes" },
    { label: "Item master", to: "/components" },
    { label: "Dependencies", to: "/impact" },
    { label: "Actions", to: "/tasks" },
    { label: "Readiness review", to: "/readiness" },
    { label: "My actions", to: "/my-tasks" },
    { label: "Approvals", to: "/approvals" },
    { label: "Change history", to: "/history" },
  ].filter((p) => !q || p.label.toLowerCase().includes(q));

  const go = (to: string) => {
    navigate(to);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-6 pt-[12vh]">
      <div
        className="overlay-in fixed inset-0 bg-black/70 backdrop-blur-[1.5px]"
        onClick={onClose}
      />
      <div className="sheet-in relative w-full max-w-[560px] overflow-hidden rounded-[12px] border border-line bg-surface shadow-pop">
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <Search size={15} className="text-ink-3" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matchedChanges[0])
                go(`/changes/${matchedChanges[0].id}`);
            }}
            placeholder="Search changes, items, pages, people…"
            className="h-6 w-full border-0 bg-transparent text-body outline-none placeholder:text-ink-4"
          />
          <span className="kbd">ESC</span>
        </div>
        <div className="scroll-thin max-h-[440px] overflow-y-auto p-2">
          {!q && (
            <>
              <PaletteGroup label="Quick actions" />
              <PaletteRow
                icon={<Plus size={13} />}
                label="New engineering change"
                hint="N"
                onClick={() => go("/changes/new")}
              />
              <PaletteRow
                icon={<ShieldCheck size={13} />}
                label="Review production readiness"
                onClick={() => go("/readiness")}
              />
              <PaletteRow
                icon={<Download size={13} />}
                label="Export change register"
                hint="CSV"
                onClick={() => go("/changes")}
              />
            </>
          )}
          {matchedChanges.length > 0 && (
            <>
              <PaletteGroup label="Engineering changes" />
              {matchedChanges.map((c) => (
                <PaletteRow
                  key={c.id}
                  icon={<Layers size={13} />}
                  label={c.title}
                  hint={c.code}
                  onClick={() => go(`/changes/${c.id}`)}
                />
              ))}
            </>
          )}
          {matchedItems.length > 0 && (
            <>
              <PaletteGroup label="Items" />
              {matchedItems.map((i) => (
                <PaletteRow
                  key={i.code}
                  icon={<Layers size={13} />}
                  label={`${i.code} · ${i.name}`}
                  hint={`rev ${i.revision}`}
                  onClick={() => go(`/components/${i.code}`)}
                />
              ))}
            </>
          )}
          {matchedUsers.length > 0 && (
            <>
              <PaletteGroup label="People" />
              {matchedUsers.map((u) => (
                <PaletteRow
                  key={u.id}
                  icon={<Avatar user={u} size={20} />}
                  label={u.name}
                  hint={ROLE_LABEL[u.role]}
                  onClick={() => go("/settings/people")}
                />
              ))}
            </>
          )}
          {pages.length > 0 && (
            <>
              <PaletteGroup label="Go to" />
              {pages.map((p) => (
                <PaletteRow
                  key={p.to}
                  icon={<ArrowRight size={13} />}
                  label={p.label}
                  onClick={() => go(p.to)}
                />
              ))}
            </>
          )}
          {matchedChanges.length === 0 &&
            matchedItems.length === 0 &&
            matchedUsers.length === 0 &&
            pages.length === 0 && (
              <div className="px-3 py-10 text-center text-dense text-ink-3">
                No results for “{query}”.
              </div>
            )}
        </div>
        <div className="flex items-center gap-3 border-t border-line bg-raised px-3.5 py-2 text-micro text-ink-3">
          <span className="flex items-center gap-1">
            <span className="kbd">↵</span> open
          </span>
          <span className="flex items-center gap-1">
            <span className="kbd">esc</span> close
          </span>
          <span className="ml-auto">
            {plural(departments.length, "department")}
          </span>
        </div>
      </div>
    </div>
  );
}

function PaletteGroup({ label }: { label: string }) {
  return (
    <div className="px-2 pb-1 pt-2 text-micro font-semibold uppercase tracking-[0.12em] text-ink-3">
      {label}
    </div>
  );
}

function PaletteRow({
  icon,
  label,
  hint,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-[6px] px-2 py-2 text-left hover:bg-raised"
    >
      <span className="text-ink-3">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-dense">{label}</span>
      {hint && <span className="font-mono text-micro text-ink-3">{hint}</span>}
    </button>
  );
}
