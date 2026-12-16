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
    <form onSubmit={onSubmit} className="mx-auto flex max-w-3xl items-end gap-3 rounded-card bg-surface p-3 sm:p-4">
      <textarea aria-label="Message" value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={handleKeyDown}
        rows={2} placeholder="Message QuietChat…" className="max-h-40 min-h-12 flex-1 resize-y rounded-lg bg-field px-4 py-3 outline-none" />
      <button disabled={busy || !value.trim()} className="rounded-lg bg-accent px-5 py-3 font-medium text-accent-text transition-colors hover:brightness-95 disabled:opacity-50">
        {busy ? '…' : 'Send'}
      </button>
    </form>
  );
}
