import { clsx } from "clsx";
import { HTMLAttributes, LabelHTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes } from "react";

// ---------- Card ----------
export function Card({ className, children, hoverable, ...props }: HTMLAttributes<HTMLDivElement> & { hoverable?: boolean }) {
  return (
    <div
      {...props}
      className={clsx(
        "bg-bg-elevated border border-border-subtle rounded-lg p-5 transition-all",
        hoverable && "hover:border-border-strong hover:-translate-y-0.5 hover:shadow-md cursor-pointer",
        className
      )}
    >
      {children}
    </div>
  );
}

// ---------- Badge ----------
type BadgeTone = "neutral" | "cyan" | "orange" | "success" | "warning" | "danger" | "info";
export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: React.ReactNode }) {
  const toneClass = {
    neutral: "bg-bg-input text-text-secondary border-border-subtle",
    cyan: "bg-[rgba(0,217,255,0.15)] text-accent-cyan border-[rgba(0,217,255,0.3)]",
    orange: "bg-[rgba(255,107,53,0.15)] text-accent-orange border-[rgba(255,107,53,0.3)]",
    success: "bg-[rgba(52,211,153,0.15)] text-success border-[rgba(52,211,153,0.3)]",
    warning: "bg-[rgba(251,191,36,0.15)] text-warning border-[rgba(251,191,36,0.3)]",
    danger: "bg-[rgba(248,113,113,0.15)] text-danger border-[rgba(248,113,113,0.3)]",
    info: "bg-[rgba(96,165,250,0.15)] text-info border-[rgba(96,165,250,0.3)]",
  }[tone];
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border leading-[1.4]",
        toneClass,
        className
      )}
    >
      {children}
    </span>
  );
}

// ---------- StatusPill (dot + label) ----------
type StatusKind = "pending" | "running" | "success" | "warning" | "error";
export function StatusPill({ kind, children }: { kind: StatusKind; children: React.ReactNode }) {
  const dotColor = {
    pending: "bg-text-muted",
    running: "bg-info animate-pulse-dot",
    success: "bg-success",
    warning: "bg-warning",
    error: "bg-danger",
  }[kind];
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-text-secondary">
      <span className={clsx("w-2 h-2 rounded-full", dotColor)} style={{ color: dotColor }} />
      {children}
    </span>
  );
}

// ---------- Avatar ----------
export function Avatar({
  label,
  size = "md",
  color,
  className,
}: {
  label: string;
  size?: "sm" | "md" | "lg";
  color?: string;
  className?: string;
}) {
  const sizeClass = {
    sm: "w-6 h-6 text-[10px]",
    md: "w-8 h-8 text-[13px]",
    lg: "w-11 h-11 text-[15px]",
  }[size];
  return (
    <span
      className={clsx(
        "inline-flex items-center justify-center font-bold text-bg-base rounded-full border-2 border-bg-elevated",
        sizeClass,
        !color && "bg-gradient-to-br from-accent-cyan to-accent-orange",
        className
      )}
      style={color ? { background: color } : undefined}
    >
      {label}
    </span>
  );
}

// ---------- Label / Hint ----------
export function Label({ children, optional, ...props }: LabelHTMLAttributes<HTMLLabelElement> & { optional?: boolean }) {
  return (
    <label {...props} className={clsx("block text-[12px] font-semibold text-text-primary mb-1.5", props.className)}>
      {children}
      {optional && <span className="text-text-muted font-normal ml-1.5">(optionnel)</span>}
    </label>
  );
}
export function Hint({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={clsx("text-[12px] text-text-muted mt-1.5", className)}>{children}</div>;
}

// ---------- Input / Textarea / Select ----------
const inputBase = "block w-full bg-bg-input border border-border-subtle rounded-md px-3 py-2 text-[13px] text-text-primary placeholder:text-text-muted hover:border-border-strong focus:outline-none focus:border-accent-cyan focus:bg-bg-elevated focus:shadow-glow-cyan transition-all";
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(inputBase, className)} />;
}
export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  // suppressHydrationWarning : neutralise les mismatchs causés par les extensions
  // navigateur (Grammarly, LanguageTool) qui injectent des attributs data-* dans le DOM.
  return <textarea {...props} suppressHydrationWarning className={clsx(inputBase, "resize-y min-h-[80px]", className)} />;
}
export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={clsx(
        inputBase,
        "appearance-none bg-no-repeat bg-right-3 pr-8",
        className
      )}
      style={{
        backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23A0A0A8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><polyline points='6 9 12 15 18 9'/></svg>")`,
        backgroundPosition: "right 10px center",
        backgroundSize: "12px",
      }}
    >
      {children}
    </select>
  );
}

// ---------- Alert ----------
type AlertTone = "info" | "success" | "warning" | "danger";
export function Alert({
  tone = "info",
  title,
  children,
  icon,
}: {
  tone?: AlertTone;
  title?: string;
  icon?: string;
  children: React.ReactNode;
}) {
  const cls = {
    info: "border-[rgba(96,165,250,0.3)] bg-[rgba(96,165,250,0.15)]",
    success: "border-[rgba(52,211,153,0.3)] bg-[rgba(52,211,153,0.15)]",
    warning: "border-[rgba(251,191,36,0.3)] bg-[rgba(251,191,36,0.15)]",
    danger: "border-[rgba(248,113,113,0.3)] bg-[rgba(248,113,113,0.15)]",
  }[tone];
  const iconColor = { info: "text-info", success: "text-success", warning: "text-warning", danger: "text-danger" }[tone];
  const defaultIcon = { info: "lucide:info", success: "lucide:check-circle-2", warning: "lucide:alert-triangle", danger: "lucide:x-circle" }[tone];
  return (
    <div className={clsx("flex gap-3 p-3 px-4 border rounded-md text-[13px]", cls)}>
      <iconify-icon icon={icon || defaultIcon} width="18" class={clsx("mt-0.5 flex-shrink-0", iconColor)}></iconify-icon>
      <div>
        {title && <h4 className="m-0 mb-1 text-[13px] font-bold text-text-primary">{title}</h4>}
        <div className="text-text-secondary text-[12px] leading-6">{children}</div>
      </div>
    </div>
  );
}

// ---------- Stepper ----------
export function Stepper({
  steps,
  current,
  onStepClick,
  clickableAllSteps,
}: {
  steps: { label: string }[];
  current: number; // 1-based
  onStepClick?: (num: number) => void;
  clickableAllSteps?: boolean; // en mode edit, tous les steps sont accessibles
}) {
  return (
    <div className="flex items-center gap-0">
      {steps.map((step, i) => {
        const num = i + 1;
        const done = num < current;
        const isCurrent = num === current;
        const clickable = !!onStepClick && (clickableAllSteps || done || isCurrent);
        const inner = (
          <div className="flex items-center gap-2 text-[12px] font-semibold">
            <div
              className={clsx(
                "w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border-[1.5px] transition-all",
                done && "bg-success border-success text-bg-base",
                isCurrent && "bg-accent-cyan border-accent-cyan text-bg-base shadow-glow-cyan",
                !done && !isCurrent && "bg-bg-input border-border-strong text-text-muted"
              )}
            >
              {done ? <iconify-icon icon="lucide:check" width="12"></iconify-icon> : num}
            </div>
            <span className={clsx(done || isCurrent ? "text-text-primary" : "text-text-muted")}>
              {step.label}
            </span>
          </div>
        );
        return (
          <div key={step.label} className="flex items-center flex-1 last:flex-none">
            {clickable ? (
              <button
                type="button"
                onClick={() => onStepClick?.(num)}
                className="cursor-pointer hover:opacity-80 transition-opacity"
                title={`Aller à l'étape ${num} : ${step.label}`}
              >
                {inner}
              </button>
            ) : (
              inner
            )}
            {i < steps.length - 1 && (
              <div className={clsx("h-[1.5px] flex-1 mx-2", done ? "bg-success" : "bg-border-subtle")} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- ProgressBar ----------
export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="w-full h-1.5 bg-bg-input rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-[width] duration-[400ms] ease-out-quart"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          background: "linear-gradient(90deg, var(--c-accent-cyan), var(--c-accent-orange))",
        }}
      />
    </div>
  );
}

// ---------- Section / Page header ----------
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between mb-6 pb-4 border-b border-border-subtle">
      <div>
        <h1 className="m-0 text-[24px] font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="m-0 mt-1 text-text-secondary text-[13px]">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------- KeyValue ----------
export function KeyValue({ items }: { items: { key: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2">
      {items.map((item) => (
        <div key={item.key} className="contents">
          <dt className="text-[12px] text-text-muted font-mono">{item.key}</dt>
          <dd className="m-0 text-[13px] text-text-primary font-medium">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
