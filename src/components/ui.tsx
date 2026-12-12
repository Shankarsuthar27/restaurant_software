import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import type { ToastItem } from '../store/HospitalityStore';

type ButtonVariant = 'primary' | 'secondary' | 'teal' | 'ghost' | 'danger' | 'outline';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const BTN_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-accent)] text-[var(--color-on-accent)] hover:bg-[var(--color-accent-hover)] border border-transparent',
  teal: 'bg-[var(--color-accent-secondary)] text-[var(--color-on-accent-secondary)] hover:opacity-95 border border-transparent',
  secondary:
    'bg-[var(--color-surface-subtle)] text-[var(--color-text)] hover:bg-[var(--color-border)] border border-[var(--color-border)]',
  outline:
    'bg-[var(--color-bg)] text-[var(--color-text)] hover:bg-[var(--color-surface)] border border-[var(--color-border-input)]',
  ghost: 'bg-transparent text-[var(--color-text-muted)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-text)] border border-transparent',
  danger: 'bg-[var(--color-danger)] text-[var(--color-on-danger)] hover:opacity-95 border border-transparent',
};

const BTN_SIZES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs rounded-[6px]',
  sm: 'h-8 px-3 text-xs rounded-[8px]',
  md: 'h-9 px-3.5 text-sm rounded-[8px]',
  lg: 'h-11 px-5 text-sm rounded-[10px]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    aria-busy={loading || undefined}
    className={`pressable inline-flex items-center justify-center gap-1.5 font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${BTN_VARIANTS[variant]} ${BTN_SIZES[size]} ${className}`}
    {...rest}
  >
    {children}
  </button>
);

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'accent' | 'teal';

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--color-surface-subtle)] text-[var(--color-text-muted)] border-[var(--color-border)]',
  success: 'bg-[#dcfce7] text-[#14532d] border-[#86efac]',
  warning: 'bg-[#fef3c7] text-[#92400e] border-[#fcd34d]',
  danger: 'bg-[#fee2e2] text-[#991b1b] border-[#fca5a5]',
  accent: 'bg-[#dbeafe] text-[#1e3a8a] border-[#93c5fd]',
  teal: 'bg-[#ccfbf1] text-[#115e59] border-[#5eead4]',
};

export const Badge: React.FC<{ variant?: BadgeVariant; className?: string; children: React.ReactNode }> = ({
  variant = 'neutral',
  className = '',
  children,
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full border whitespace-nowrap ${BADGE_CLASSES[variant]} ${className}`}
  >
    {children}
  </span>
);

export const Card: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => (
  <div
    className={`bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] transition-[box-shadow,border-color,transform] duration-200 hover:-translate-y-px hover:shadow-md ${className}`}
  >
    {children}
  </div>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }> = ({
  label,
  error,
  className = '',
  id,
  ...rest
}) => {
  const inputId = id || (label ? `inp-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-[var(--color-text-muted)]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`h-9 px-3 text-sm bg-[var(--color-bg)] text-[var(--color-text)] border rounded-[8px] border-[var(--color-border-input)] transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] focus:border-[var(--color-accent)] placeholder:text-[var(--color-text-muted)]/60 ${className}`}
        {...rest}
      />
      {error && <span className="text-xs text-[var(--color-danger)]">{error}</span>}
    </div>
  );
};

export const Select: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string; children: React.ReactNode }
> = ({ label, className = '', id, children, ...rest }) => {
  const selectId = id || (label ? `sel-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={selectId} className="text-xs font-medium text-[var(--color-text-muted)]">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`h-9 px-2.5 text-sm bg-[var(--color-bg)] text-[var(--color-text)] border rounded-[8px] border-[var(--color-border-input)] transition-[border-color,box-shadow,background-color] duration-150 focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)] ${className}`}
        {...rest}
      >
        {children}
      </select>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'md', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widths = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  };

  return createPortal(
    <div
      className="overlay-enter fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`modal-enter w-full ${widths[size]} max-h-[90vh] flex flex-col bg-[var(--color-bg)] rounded-[var(--radius-lg)] shadow-[var(--shadow-pop)] border border-[var(--color-border)] overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--color-border)] bg-[var(--color-surface)] shrink-0">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--color-text-muted)]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
};

export const Drawer: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  wide?: boolean;
  compact?: boolean;
  overlay?: boolean;
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, wide = false, compact = false, overlay = true, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className={`overlay-enter fixed inset-0 z-[100] flex justify-end ${overlay ? 'bg-slate-900/45 backdrop-blur-[1px]' : 'pointer-events-none'}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`drawer-enter pointer-events-auto h-screen min-h-screen w-full ${wide ? 'max-w-4xl' : compact ? 'max-w-sm' : 'max-w-md'} bg-[var(--color-surface)] shadow-[var(--shadow-pop)] border-l border-[var(--color-border)] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-[var(--color-bg)] border-b border-[var(--color-border)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--color-text-muted)]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-surface-subtle)] hover:text-[var(--color-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>,
    document.body
  );
};

export const DietDot: React.FC<{ type: 'veg' | 'non_veg' | 'egg' | 'other' }> = ({ type }) => {
  const color =
    type === 'veg'
      ? 'border-[#15803d] text-[#15803d]'
      : type === 'non_veg'
      ? 'border-[#b91c1c] text-[#b91c1c]'
      : 'border-[#b45309] text-[#b45309]';
  const fill = type === 'veg' ? 'bg-[#15803d]' : type === 'non_veg' ? 'bg-[#b91c1c]' : 'bg-[#b45309]';
  return (
    <span
      title={type.replace('_', ' ')}
      className={`inline-flex items-center justify-center w-3.5 h-3.5 border rounded-[3px] shrink-0 ${color}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${fill}`} />
    </span>
  );
};

export const EmptyState: React.FC<{ title: string; description: string; action?: React.ReactNode }> = ({
  title,
  description,
  action,
}) => (
  <div className="flex flex-col items-center justify-center text-center py-12 px-4 border border-dashed border-[var(--color-border)] rounded-[var(--radius-md)] bg-[var(--color-bg)]">
    <p className="text-sm font-semibold text-[var(--color-text)]">{title}</p>
    <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-sm">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ToastContainer: React.FC<{ toasts: ToastItem[]; onDismiss: (id: string) => void }> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;
  const styles = {
    success: 'bg-[#14532d] text-white border-[#15803d]',
    error: 'bg-[#991b1b] text-white border-[#b91c1c]',
    warning: 'bg-[#92400e] text-white border-[#b45309]',
    info: 'bg-[#1e3a8a] text-white border-[#1e40af]',
  };
  const icons = {
    success: CheckCircle2,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  };
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => {
        const Icon = icons[t.kind];
        return (
          <div
            key={t.id}
            role="status"
            className={`toast-enter flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] border shadow-[var(--shadow-pop)] text-sm ${styles[t.kind]}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1">{t.message}</span>
            <button type="button" onClick={() => onDismiss(t.id)} aria-label="Dismiss" className="opacity-80 hover:opacity-100 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

