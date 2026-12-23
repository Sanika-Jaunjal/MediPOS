const VARIANTS = {
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-orange-50 text-orange-700 border-orange-200',
  amber: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-blue-50 text-blue-700 border-blue-200',
  navy: 'bg-[#0b1739]/10 text-[#0b1739] border-[#0b1739]/20',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function Badge({ children, variant = 'neutral', className = '', dot = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${VARIANTS[variant] || VARIANTS.neutral} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            variant === 'success'
              ? 'bg-emerald-500'
              : variant === 'danger'
              ? 'bg-rose-500'
              : variant === 'warning' || variant === 'amber'
              ? 'bg-amber-500'
              : 'bg-blue-600'
          }`}
        />
      )}
      {children}
    </span>
  );
}
