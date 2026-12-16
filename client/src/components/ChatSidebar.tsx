import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Chat } from '../api/chats.ts';
import { Icon } from './Icon.tsx';
import { IconButton } from './IconButton.tsx';

type Props = {
  chats: Chat[];
  chatId?: string;
  userName?: string;
  open: boolean;
  collapsed: boolean;
  onNewChat: () => void;
  onSignOut: () => void;
  onClose: () => void;
  onCollapse: () => void;
};

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join('') || '?';
}

export function ChatSidebar({ chats, chatId, userName, open, collapsed, onNewChat, onSignOut, onClose, onCollapse }: Props) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const visibleChats = search ? chats.filter((chat) => (chat.title || 'New chat').toLowerCase().includes(search)) : chats;

  return (
    <>
      {open && <button aria-label="Close menu" onClick={onClose} className="fixed inset-0 z-10 bg-overlay md:hidden" />}
      <aside className={`${open ? 'translate-x-0' : '-translate-x-full max-md:invisible'} ${collapsed ? 'md:hidden' : ''} fixed inset-y-0 left-0 z-20 flex w-72 flex-col bg-sidebar px-4 py-5 transition-[translate,visibility] md:static md:translate-x-0`}>
        <div className="mb-6 flex items-center justify-between pl-2">
          <Link to="/chats" onClick={onClose} className="font-display text-2xl tracking-tight">QuietChat</Link>
          <IconButton label="Close sidebar" onClick={onCollapse}><Icon name="panel" /></IconButton>
        </div>
        <button onClick={onNewChat}
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-accent font-medium text-accent-text transition-colors hover:bg-accent-hover">
          <Icon name="plus" />
          New chat
        </button>
        <label className="relative mt-4 block">
          <span className="sr-only">Search chats</span>
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search chats"
            className="h-11 w-full appearance-none rounded-full border-0 bg-background pl-11 pr-4 text-sm placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none" />
        </label>
        <p className="mb-2 mt-8 px-4 text-xs font-medium text-muted">Recent</p>
        <nav aria-label="Chats" className="-mx-1 flex-1 space-y-1 overflow-y-auto px-1 pb-1">
          {visibleChats.map((chat) => {
            const active = chatId === chat.id;
            return (
              <Link key={chat.id} to={`/chats/${chat.id}`} onClick={onClose} aria-current={active ? 'page' : undefined}
                className={`block truncate rounded-full px-4 py-2.5 text-sm transition-colors ${active ? 'bg-surface font-medium text-text' : 'text-muted hover:bg-hover hover:text-text'}`}>
                {chat.title || 'New chat'}
              </Link>
            );
          })}
          {visibleChats.length === 0 && (
            <p className="px-4 py-2 text-sm text-muted">{search ? 'No matching chats' : 'No chats yet'}</p>
          )}
        </nav>
        <div className="mt-4 flex items-center gap-3 pl-1">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-xs font-medium text-accent">
            {initials(userName)}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{userName}</span>
          <IconButton label="Sign out" onClick={onSignOut}><Icon name="log-out" /></IconButton>
        </div>
      </aside>
    </>
  );
}
