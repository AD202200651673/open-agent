import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { createChat, listChats, listMessages, streamMessage, type Chat, type Message } from '../api/chats.ts';
import { readSseStream, type StreamEvent } from '../api/sse.ts';
import { useAuth } from '../auth/AuthContext.tsx';
import { AppHeader } from '../components/AppHeader.tsx';
import { ChatSidebar } from '../components/ChatSidebar.tsx';
import { MessageInput } from '../components/MessageInput.tsx';
import { MessageList } from '../components/MessageList.tsx';

type ActiveTool = { name: string; status: 'started' | 'finished' };

export function ChatPage() {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTools, setActiveTools] = useState<ActiveTool[]>([]);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listChats().then(setChats)
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Unable to load chats.'));
  }, []);

  useEffect(() => {
    if (!chatId) { setMessages([]); return; }
    listMessages(chatId).then(setMessages)
      .catch((reason: unknown) => setError(reason instanceof ApiError ? reason.message : 'Unable to load messages.'));
  }, [chatId]);

  useEffect(() => bottom.current?.scrollIntoView({ behavior: 'smooth' }), [messages]);

  async function newChat() {
    setError('');
    try {
      const chat = await createChat();
      setChats((current) => [chat, ...current]);
      setSidebarOpen(false);
      navigate(`/chats/${chat._id}`);
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Unable to create a chat.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = prompt.trim();
    if (!content || busy) return;
    setPrompt('');
    setError('');
    setActiveTools([]);
    setBusy(true);
    try {
      let activeId = chatId;
      if (!activeId) {
        const chat = await createChat();
        activeId = chat._id;
        setChats((current) => [chat, ...current]);
        navigate(`/chats/${activeId}`, { replace: true });
      }
      setMessages((current) => [...current,
        { _id: crypto.randomUUID(), role: 'user', content },
        { _id: 'assistant-pending', role: 'assistant', content: '' },
      ]);
      const response = await streamMessage(activeId, content);
      if (!response.body) throw new Error('The server did not start a response stream.');
      for await (const event of readSseStream(response.body)) applyEvent(event);
      setChats((current) => current.map((chat) =>
        chat._id === activeId && chat.title === 'New chat' ? { ...chat, title: content.slice(0, 40) } : chat));
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'The assistant could not reply. Please try again.');
      setMessages((current) => current.filter((message) => message._id !== 'assistant-pending'));
    } finally {
      setBusy(false);
    }
  }

  function applyEvent(event: StreamEvent) {
    if (event.type === 'token') {
      setMessages((current) => current.map((message) =>
        message._id === 'assistant-pending' ? { ...message, content: message.content + event.text } : message));
    } else if (event.type === 'tool') {
      setActiveTools((current) => {
        const existing = current.filter((tool) => tool.name !== event.name);
        return [...existing, { name: event.name, status: event.status }];
      });
    } else if (event.type === 'done') {
      setMessages((current) => current.map((message) =>
        message._id === 'assistant-pending'
          ? { ...message, _id: event.messageId, content: event.text, toolsUsed: event.toolsUsed }
          : message));
    } else if (event.type === 'error') {
      setError(event.message);
    }
  }

  return (
    <div className="flex h-screen min-h-[480px] bg-background">
      <ChatSidebar chats={chats} chatId={chatId} userName={user?.name} open={sidebarOpen}
        onNewChat={() => void newChat()} onSignOut={() => void logout()} onClose={() => setSidebarOpen(false)} />
      <main className="flex min-w-0 flex-1 flex-col">
        <AppHeader onMenuClick={() => setSidebarOpen(true)} />
        <section className="flex-1 overflow-y-auto px-4 py-8">
          <MessageList messages={messages} busy={busy} activeTools={activeTools} />
          <div ref={bottom} />
        </section>
        <div className="w-full px-4 pb-5">
          {error && <p role="alert" className="mx-auto mb-2 max-w-3xl text-sm text-danger">{error}</p>}
          <MessageInput value={prompt} busy={busy} onChange={setPrompt} onSubmit={submit} />
          <p className="mt-2 text-center text-xs text-muted">AI can make mistakes. Check important information.</p>
        </div>
      </main>
    </div>
  );
}
