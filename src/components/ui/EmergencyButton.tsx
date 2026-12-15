export function EmergencyButton({
  onClick,
  className = '',
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-100 px-3.5 py-1.5 text-xs font-bold tracking-tight text-red-900 shadow-xs transition-[background-color,border-color,box-shadow,transform] duration-150 hover:border-red-300 hover:bg-red-200/80 hover:shadow-sm active:scale-[0.97] dark:border-red-800/80 dark:bg-red-950/75 dark:text-red-200 dark:hover:border-red-700 dark:hover:bg-red-900/80 ${className}`.trim()}
      title="Open Emergency Case blood lookup & urgent request dispatch"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 shrink-0"
        aria-hidden="true"
      >
        <path
          d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
          fill="#991b1b"
        />
        <path
          d="M12 9v4.5M12 17h.01"
          stroke="#fee2e2"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span>Emergency</span>
    </button>
  );
}
