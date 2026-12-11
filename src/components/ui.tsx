import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Info,
  Upload,
  X,
} from "lucide-react";
import { cn, type Tone } from "../lib/utils";
import { useDemo } from "../lib/store";
import type { User } from "../lib/types";

/* ---------------------------------- tone ---------------------------------- */

const toneChip: Record<Tone, string> = {
  neutral: "bg-sunken text-ink-2",
  good: "bg-ready-soft text-ready",
  warn: "bg-risk-soft text-risk",
  critical: "bg-blocked-soft text-blocked",
  info: "bg-info-soft text-info",
  accent: "bg-accent-soft text-accent-ink",
};
const toneDot: Record<Tone, string> = {
  neutral: "bg-ink-3",
  good: "bg-ready",
  warn: "bg-risk",
  critical: "bg-blocked",
  info: "bg-info",
  accent: "bg-accent",
};
const toneCallout: Record<Tone, string> = {
  neutral: "bg-raised border-line text-ink-2",
  good: "bg-ready-soft/60 border-ready-line text-ready",
  warn: "bg-risk-soft/70 border-risk-line text-risk",
  critical: "bg-blocked-soft/70 border-blocked-line text-blocked",
  info: "bg-info-soft/60 border-info-line text-info",
  accent: "bg-accent-soft/70 border-accent-line text-accent-ink",
};
const toneIcon: Record<Tone, ReactNode> = {
  neutral: <Info size={14} />,
  good: <CheckCircle2 size={14} />,
  warn: <AlertTriangle size={14} />,
  critical: <AlertTriangle size={14} />,
  info: <Info size={14} />,
  accent: <Info size={14} />,
};

/* --------------------------------- atoms ---------------------------------- */

export function Chip({
  tone = "neutral",
  dot = false,
  children,
  className,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("chip", toneChip[tone], className)}>
      {dot && <span className={cn("chip-dot", toneDot[tone])} />}
      {children}
    </span>
  );
}

type ButtonVariant = "primary" | "default" | "ghost" | "accent" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export function Button({
  variant = "default",
  size = "md",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type="button"
      className={cn(
        "btn",
        `btn-${variant}`,
        size !== "md" && `btn-${size}`,
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn("icon-btn", className)}
      {...props}
    >
      {children}
    </button>
  );
}

export function Avatar({
  user,
  size = 24,
  ring = false,
  className,
}: {
  user?: Pick<User, "name" | "initials" | "tone">;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex flex-none items-center justify-center rounded-full font-semibold text-white select-none",
        ring && "ring-2 ring-surface",
        className,
      )}
      style={{
        width: size,
        height: size,
        background: user?.tone ?? "#4b4b58",
        fontSize: size >= 28 ? 12 : size >= 24 ? 11 : 10,
        letterSpacing: "0.01em",
      }}
      title={user?.name}
      aria-label={user?.name}
    >
      {user?.initials ?? "—"}
    </span>
  );
}

export function AvatarStack({
  users,
  max = 4,
  size = 22,
}: {
  users: User[];
  max?: number;
  size?: number;
}) {
  const shown = users.slice(0, max);
  const rest = users.length - shown.length;
  return (
    <span className="inline-flex items-center">
      {shown.map((u, i) => (
        <span key={u.id} style={{ marginLeft: i === 0 ? 0 : -6 }}>
          <Avatar user={u} size={size} ring />
        </span>
      ))}
      {rest > 0 && (
        <span
          className="inline-flex items-center justify-center rounded-full bg-sunken text-meta font-medium text-ink-2 ring-2 ring-surface"
          style={{ width: size, height: size, marginLeft: -6 }}
        >
          +{rest}
        </span>
      )}
    </span>
  );
}

export function Panel({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("panel", className)}>{children}</div>;
}

export function PanelHead({
  title,
  caption,
  action,
  className,
}: {
  title: ReactNode;
  caption?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("panel-head", className)}>
      <div className="min-w-0">
        <div className="text-title font-semibold">{title}</div>
        {caption && (
          <div className="mt-1 text-dense text-ink-3">{caption}</div>
        )}
      </div>
      {action}
    </div>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return <div className="kicker">{children}</div>;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {icon && (
        <div className="mb-3 flex size-9 items-center justify-center rounded-lg border border-line bg-raised text-ink-3">
          {icon}
        </div>
      )}
      <div className="text-title font-semibold">{title}</div>
      {description && (
        <p className="mt-1.5 max-w-[380px] text-body leading-relaxed text-ink-3">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Callout({
  tone = "neutral",
  title,
  children,
  icon,
  className,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-md border px-3.5 py-3 text-body leading-relaxed",
        toneCallout[tone],
        className,
      )}
    >
      <span className="mt-[1px] flex-none opacity-80">
        {icon ?? toneIcon[tone]}
      </span>
      <div className="min-w-0">
        {title && <div className="font-semibold">{title}</div>}
        {children && (
          <div className={cn(title ? "mt-0.5" : undefined, "opacity-90")}>{children}</div>
        )}
      </div>
    </div>
  );
}

/* --------------------------------- forms ---------------------------------- */

export function Field({
  label,
  hint,
  required,
  error,
  htmlFor,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  required?: boolean;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label && (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
          {required && <span className="ml-0.5 text-accent">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-dense text-blocked">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-dense text-ink-3">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("input", className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("input", className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn("input", className)} {...props}>
      {children}
    </select>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-2.5",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <span
        className={cn(
          "mt-[1px] flex size-[15px] flex-none items-center justify-center rounded-[4px] border transition-colors",
          checked
            ? "border-accent bg-accent text-white"
            : "border-line-strong bg-surface",
        )}
      >
        {checked && <Check size={11} strokeWidth={3} />}
      </span>
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="min-w-0">
        <span className="block text-body font-medium leading-snug">
          {label}
        </span>
        {description && (
          <span className="mt-0.5 block text-dense leading-snug text-ink-3">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div className="min-w-0">
        <label htmlFor={id} className="text-body font-medium">
          {label}
        </label>
        {description && (
          <p className="mt-0.5 max-w-[520px] text-dense leading-relaxed text-ink-3">
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-[18px] w-[32px] flex-none rounded-full border transition-colors",
          checked
            ? "border-accent bg-accent"
            : "border-line-strong bg-sunken",
        )}
      >
        <span
          className={cn(
            "absolute top-[2px] size-[12px] rounded-full bg-white shadow-sm transition-all",
            checked ? "left-[17px]" : "left-[2px]",
          )}
        />
      </button>
    </div>
  );
}

export function UploadButton({
  onPick,
  label = "Attach file",
  size = "sm",
  variant = "default",
  accept,
}: {
  onPick: (file: File) => void;
  label?: string;
  size?: ButtonSize;
  variant?: ButtonVariant;
  accept?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
      <Button
        size={size}
        variant={variant}
        onClick={() => ref.current?.click()}
      >
        <Upload size={13} />
        {label}
      </Button>
    </>
  );
}

export function FileGlyph({
  kind,
  size = 28,
}: {
  kind: string;
  size?: number;
}) {
  const label =
    kind === "drawing"
      ? "DWG"
      : kind === "procedure"
        ? "DOC"
        : kind === "inspection"
          ? "INS"
          : kind === "supplier"
            ? "SUP"
            : kind === "note"
              ? "PDF"
              : "FILE";
  return (
    <span
      className="inline-flex flex-none items-center justify-center rounded-[4px] border border-line bg-raised font-mono text-micro font-medium tracking-wide text-ink-3"
      style={{ width: size, height: size }}
    >
      {label}
    </span>
  );
}

/* -------------------------------- overlays -------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = 560,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto p-6 pt-[9vh]">
      <div
        className="overlay-in fixed inset-0 bg-black/70 backdrop-blur-[1.5px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        className="sheet-in relative w-full rounded-[12px] border border-line-strong bg-surface shadow-pop"
        style={{ maxWidth: width }}
      >
        <div className="flex items-start justify-between gap-6 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-title font-semibold">
              {title}
            </h2>
            {description && (
              <p className="mt-1 max-w-[440px] text-dense leading-relaxed text-ink-3">
                {description}
              </p>
            )}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-line bg-raised px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 540,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <div
        className="overlay-in absolute inset-0 bg-black/70 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="drawer-in absolute right-0 top-0 flex h-full flex-col border-l border-line-strong bg-surface shadow-pop"
        style={{ width: `min(${width}px, 96vw)` }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="text-title font-semibold">
              {title}
            </div>
            {subtitle && (
              <div className="mt-1 text-dense text-ink-3">{subtitle}</div>
            )}
          </div>
          <IconButton label="Close panel" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>
        {footer && (
          <div className="border-t border-line bg-raised px-5 py-3">{footer}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/* --------------------------------- toasts --------------------------------- */

export function ToastHost() {
  const toasts = useDemo((s) => s.toasts);
  return createPortal(
    <div className="pointer-events-none fixed bottom-5 right-5 z-[80] flex w-[340px] flex-col gap-2">
      {toasts.map((t) => (
        <ToastCard key={t.id} id={t.id} />
      ))}
    </div>,
    document.body,
  );
}

function ToastCard({ id }: { id: string }) {
  const toast = useDemo((s) => s.toasts.find((t) => t.id === id));
  const dismiss = useDemo((s) => s.dismissToast);
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(id), 5200);
    return () => window.clearTimeout(timer);
  }, [id, dismiss]);
  if (!toast) return null;
  const tone = toast.tone;
  return (
    <div className="sheet-in pointer-events-auto flex items-start gap-2.5 rounded-[8px] border border-line bg-surface px-3.5 py-3 shadow-pop">
      <span
        className={cn(
          "mt-0.5 flex size-5 flex-none items-center justify-center rounded-full",
          toneChip[tone],
        )}
      >
        {tone === "good" ? <Check size={12} /> : toneIcon[tone]}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-body font-semibold leading-snug">{toast.title}</div>
        {toast.description && (
          <div className="mt-0.5 text-dense leading-snug text-ink-3">
            {toast.description}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismiss(id)}
        className="mt-0.5 text-ink-3 hover:text-ink"
        aria-label="Dismiss"
      >
        <X size={13} />
      </button>
    </div>
  );
}

/* -------------------------------- segmented ------------------------------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<{ value: T; label: ReactNode; count?: number }>;
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-0.5 rounded-[6px] border border-line bg-sunken/70 p-0.5",
        className,
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex h-[28px] items-center gap-1.5 rounded-[4px] px-2.5 text-dense font-medium transition-colors",
            value === o.value
              ? "bg-surface text-ink shadow-[0_1px_2px_rgb(21_23_26/0.08)]"
              : "text-ink-3 hover:text-ink",
          )}
        >
          {o.label}
          {o.count != null && (
            <span className="font-mono text-micro opacity-60">{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/* --------------------------------- misc ---------------------------------- */

export function DueText({
  dateOnly,
  done,
}: {
  dateOnly: string;
  done?: boolean;
}) {
  const overdue = !done && new Date(dateOnly + "T12:00:00").getTime() < Date.now();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-dense",
        overdue ? "font-semibold text-blocked" : "text-ink-2",
      )}
    >
      {overdue && <AlertTriangle size={11} />}
      {done
        ? new Date(dateOnly + "T12:00:00").toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })
        : undefined}
    </span>
  );
}

export function MiniBar({
  value,
  tone = "neutral",
  segments = 12,
}: {
  value: number;
  tone?: Tone;
  segments?: number;
}) {
  const filled = Math.round((value / 100) * segments);
  return (
    <div className="flex items-center gap-[2px]" aria-hidden>
      {Array.from({ length: segments }).map((_, i) => (
        <span
          key={i}
          className={cn(
            "h-[3px] flex-1 rounded-full",
            i < filled ? toneDot[tone] : "bg-line",
          )}
        />
      ))}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = "accent",
  height = 4,
}: {
  value: number;
  tone?: Tone;
  height?: number;
}) {
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-sunken"
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-all", toneDot[tone])}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[132px_1fr] gap-3 py-2">
      <dt className="text-dense text-ink-3">{label}</dt>
      <dd className="min-w-0 text-dense leading-relaxed">{children}</dd>
    </div>
  );
}

export function Chevron() {
  return <ChevronDown size={13} className="text-ink-3" />;
}

/* ------------------------------ search input ------------------------------ */

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
  shortcut,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  shortcut?: boolean;
}) {
  const id = useId();
  return (
    <div className={cn("relative", className)}>
      <svg
        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3"
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.2-3.2" />
      </svg>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input h-[32px] pl-[30px] pr-14 text-body"
      />
      {shortcut && (
        <span className="pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          <span className="kbd">⌘</span>
          <span className="kbd">K</span>
        </span>
      )}
    </div>
  );
}

/* --------------------------------- context -------------------------------- */

const ModalCtx = createContext<((node: ReactNode) => void) | null>(null);
export const useModalHost = () => useContext(ModalCtx);
