export function Card({ children, className = '' }) {
  return <div className={`bg-white dark:bg-ink-900 rounded-xl border border-ink-100 dark:border-ink-800 shadow-sm ${className}`}>{children}</div>;
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-ink-100 rounded ${className}`} />;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-ink-50 dark:bg-ink-800/60 flex items-center justify-center mb-4">
          <Icon size={22} className="text-ink-600 dark:text-ink-100/60" />
        </div>
      )}
      <div className="font-display text-lg text-ink-900 dark:text-ink-50">{title}</div>
      {description && <p className="text-sm text-ink-600 dark:text-ink-100/60 mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Badge({ children, tone = 'ink' }) {
  const tones = {
    ink: 'bg-ink-50 dark:bg-ink-800/60 text-ink-700 border-ink-100 dark:border-ink-800',
    brass: 'bg-brass-50 text-brass-700 border-brass-200',
    sage: 'bg-sage-50 text-sage-700 border-sage-200',
    danger: 'bg-danger-100 text-danger-500 border-danger-500/20',
  };
  return (
    <span className={`inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full border ${tones[tone]}`}>
      {children}
    </span>
  );
}
