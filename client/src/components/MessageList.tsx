import type { Message } from '../api/chats.ts';
import { ToolBadge } from './ToolBadge.tsx';

type Props = { messages: Message[]; busy: boolean; activeTools: { name: string; status: 'started' | 'finished' }[] };

export function MessageList({ messages, busy, activeTools }: Props) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {messages.length === 0 ? (
        <div className="grid min-h-[50vh] place-content-center text-center">
          <p className="mb-3 text-sm font-medium text-accent">Your thoughtful assistant</p>
          <h1 className="text-3xl font-semibold">What would you like to explore?</h1>
          <p className="mt-3 text-muted">Ask a question, work through an idea, or get help with a task.</p>
        </div>
      ) : messages.map((message) => (
        <article key={message._id} className={`max-w-[85%] whitespace-pre-wrap rounded-card px-4 py-3 ${message.role === 'user' ? 'ml-auto bg-accent text-accent-text' : 'border border-border bg-surface'}`}>
          {message.content || (busy ? <span className="text-muted">Thinking…</span> : null)}
          {!!message.toolsUsed?.length && (
            <div className="mt-3 flex flex-wrap gap-2">
              {message.toolsUsed.map((name) => <ToolBadge key={name} name={name} />)}
            </div>
          )}
          {message._id === 'assistant-pending' && !!activeTools.length && (
            <div className="mt-3 flex flex-wrap gap-2">
              {activeTools.map((tool) => <ToolBadge key={tool.name} {...tool} />)}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
