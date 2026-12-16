import type { FormEvent, KeyboardEvent } from 'react';

type Props = { value: string; busy: boolean; onChange: (value: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void };

export function MessageInput({ value, busy, onChange, onSubmit }: Props) {
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }
  return (
    <form onSubmit={onSubmit} className="mx-auto flex max-w-3xl items-end gap-3 rounded-card border border-border bg-surface p-3">
      <textarea aria-label="Message" value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={handleKeyDown}
        rows={2} placeholder="Message QuietChat…" className="max-h-40 min-h-12 flex-1 resize-y bg-transparent px-2 py-2 outline-none" />
      <button disabled={busy || !value.trim()} className="rounded-card bg-accent px-4 py-2 font-medium text-accent-text disabled:opacity-50">
        {busy ? '…' : 'Send'}
      </button>
    </form>
  );
}
