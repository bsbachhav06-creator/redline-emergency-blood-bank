import { SCHEMA_FINDINGS } from '../data/schemaAudit';
import { StatusBadge } from './ui/Badge';
import { Modal } from './ui/Modal';

export function SchemaAuditModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="MySQL Schema Audit & Assumptions"
      subtitle="Inconsistencies, missing columns, and stored-procedure findings detected in the supplied SQL."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-3">
        {SCHEMA_FINDINGS.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-800/50"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-slate-800 dark:text-neutral-200">{item.table}</span>
              <StatusBadge value={item.severity === 'High' ? 'High' : item.severity === 'Medium' ? 'Pending' : 'Scheduled'} />
            </div>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-neutral-100">{item.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-neutral-400">{item.detail}</p>
            <p className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
              <span className="font-semibold text-slate-900 dark:text-neutral-100">Handling: </span>
              {item.handling}
            </p>
          </div>
        ))}
      </div>
    </Modal>
  );
}
