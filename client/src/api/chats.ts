import { request, requestStream } from './client.ts';

export type Chat = { _id: string; title: string };
export type Message = { _id: string; role: 'user' | 'assistant'; content: string; toolsUsed?: string[] };

export async function listChats(): Promise<Chat[]> {
  return (await request<{ chats: Chat[] }>('/chats')).chats;
}

export async function createChat(): Promise<Chat> {
  return (await request<{ chat: Chat }>('/chats', { method: 'POST', body: JSON.stringify({}) })).chat;
}

export async function listMessages(chatId: string): Promise<Message[]> {
  return (await request<{ messages: Message[] }>(`/chats/${chatId}/messages`)).messages;
}

export function streamMessage(chatId: string, content: string): Promise<Response> {
  return requestStream(`/chats/${chatId}/messages`, { method: 'POST', body: JSON.stringify({ content }) });
}
