import { Link } from 'react-router-dom';
import type { Chat } from '../api/chats.ts';

type Props = {
  chats: Chat[];
  chatId?: string;
  userName?: string;
  open: boolean;
  onNewChat: () => void;
  onSignOut: () => void;
  onClose: () => void;
};

export function ChatSidebar({ chats, chatId, userName, open, onNewChat, onSignOut, onClose }: Props) {
  return (
    <>
      {open && <button aria-label="Close menu" onClick={onClose} className="fixed inset-0 z-10 bg-overlay md:hidden" />}
      <aside className={`${open ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-20 flex w-72 flex-col border-r border-border bg-surface p-4 transition-transform md:static md:translate-x-0`}>
        <Link to="/chats" onClick={onClose} className="mb-6 px-2 text-xl font-semibold">QuietChat</Link>
        <button onClick={onNewChat} className="mb-4 rounded-card bg-accent px-4 py-3 text-left font-medium text-accent-text">+ New chat</button>
        <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted">Recent</p>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {chats.map((chat) => <Link key={chat._id} to={`/chats/${chat._id}`} onClick={onClose}
            className={`block truncate rounded-card px-3 py-2 text-sm hover:bg-background ${chatId === chat._id ? 'bg-background font-medium' : 'text-muted'}`}>
            {chat.title || 'New chat'}
          </Link>)}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
          <span className="truncate text-sm text-muted">{userName}</span>
          <button onClick={onSignOut} className="text-sm text-muted hover:text-text">Sign out</button>
        </div>
      </aside>
    </>
  );
}
