export function ToolBadge({ name, status = 'finished' }: { name: string; status?: 'started' | 'finished' }) {
  return (
    <span className="inline-flex rounded-full bg-field px-3 py-1.5 text-xs text-muted">
      {status === 'started' ? `Using ${name}…` : name}
    </span>
  );
}
