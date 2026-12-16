export function ToolBadge({ name, status = 'finished' }: { name: string; status?: 'started' | 'finished' }) {
  return (
    <span className="inline-flex rounded-full border border-border px-2 py-1 text-xs text-muted">
      {status === 'started' ? `Using ${name}…` : name}
    </span>
  );
}
