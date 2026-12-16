import type { RequestHandler } from 'express';
import { matchedData } from 'express-validator';
import { chatDAO } from '../DAO/chat.dao.js';
import type { ChatDAO } from '../DAO/chat.dao.js';
import { messageDAO } from '../DAO/message.dao.js';
import type { MessageDAO } from '../DAO/message.dao.js';
import { streamAgentReply } from '../agent/streamAgentReply.js';
import type { buildAgent } from '../agent/agent.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { startSsePing, writeSseEvent } from '../utils/sse.js';

type Agent = ReturnType<typeof buildAgent>;
type AgentGetter = () => Agent;

/** Handles owner-scoped chats and their server-sent assistant replies. */
export class ChatController {
  constructor(
    private readonly getAgent: AgentGetter,
    private readonly chats: ChatDAO = chatDAO,
    private readonly messages: MessageDAO = messageDAO,
  ) {}

  /** Creates a chat for the signed-in user. */
  create: RequestHandler = async (req, res) => {
    const { title } = matchedData<{ title?: string }>(req);
    const chat = await this.chats.create(req.userId!, title);
    sendSuccess(res, 201, 'Chat created', { chat });
  };

  /** Lists the signed-in user's recent chats. */
  list: RequestHandler = async (req, res) => {
    const chats = await this.chats.listByUser(req.userId!);
    sendSuccess(res, 200, 'Chats retrieved', { chats });
  };

  /** Returns a chat only when it belongs to the signed-in user. */
  get: RequestHandler = async (req, res) => {
    const { chatId } = matchedData<{ chatId: string }>(req);
    const chat = await this.chats.findByIdForUser(chatId, req.userId!);
    if (!chat) throw new AppError(404, 'CHAT_NOT_FOUND', 'Chat not found');
    sendSuccess(res, 200, 'Chat retrieved', { chat });
  };

  /** Lists chronological messages after checking chat ownership. */
  listMessages: RequestHandler = async (req, res) => {
    const { chatId } = matchedData<{ chatId: string }>(req);
    const chat = await this.chats.findByIdForUser(chatId, req.userId!);
    if (!chat) throw new AppError(404, 'CHAT_NOT_FOUND', 'Chat not found');
    const messages = await this.messages.listByChat(chatId);
    sendSuccess(res, 200, 'Messages retrieved', { messages });
  };

  /** Saves a user message and streams the assistant response as SSE. */
  sendMessage: RequestHandler = async (req, res) => {
    const { chatId, content } = matchedData<{ chatId: string; content: string }>(req);
    const userId = req.userId!;
    const chat = await this.chats.findByIdForUser(chatId, userId);
    if (!chat) throw new AppError(404, 'CHAT_NOT_FOUND', 'Chat not found');

    await this.messages.create({ chatId, userId, role: 'user', content });
    if (chat.title === 'New chat') {
      await this.chats.updateTitle(chatId, content.slice(0, 40));
    }
    const recentMessages = await this.messages.findRecentForChat(chatId, 20);
    const history = recentMessages.map((message) => ({
      role: message.role,
      content: message.content,
    }));
    const agent = this.getAgent();

    res.status(200).set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.flushHeaders();
    const abortController = new AbortController();
    const onClose = () => {
      if (!res.writableEnded) abortController.abort();
    };
    res.on('close', onClose);
    const stopPing = startSsePing(res);

    try {
      for await (const event of streamAgentReply(agent, history, abortController.signal)) {
        if (event.type === 'done') {
          const assistantMessage = await this.messages.create({
            chatId,
            userId,
            role: 'assistant',
            content: event.text,
            toolsUsed: event.toolsUsed,
          });
          await this.chats.touch(chatId);
          writeSseEvent(res, {
            type: 'done',
            messageId: assistantMessage._id.toString(),
            text: event.text,
            toolsUsed: event.toolsUsed,
          });
          break;
        }
        writeSseEvent(res, event);
      }
      if (!res.destroyed && !res.writableEnded) res.end();
    } catch (error) {
      if (abortController.signal.aborted || res.destroyed) return;
      console.error(error);
      writeSseEvent(res, {
        type: 'error',
        message: "The assistant couldn't reply. Please try again.",
      });
      res.end();
    } finally {
      stopPing();
      res.off('close', onClose);
    }
  };
}
