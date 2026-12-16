import { ChatModel } from '../models/chat.model.js';
import type { ChatRecord } from '../models/chat.model.js';

/** Provides chat persistence scoped to its owner. */
export class ChatDAO {
  /** Creates a chat for its owner. */
  async create(userId: string, title?: string) {
    return (await ChatModel.create({ userId, ...(title ? { title } : {}) })) as ChatRecord & { id: string };
  }

  /** Lists a user's newest chats first, capped at fifty. */
  async listByUser(userId: string) {
    return ChatModel.find({ userId }).sort({ updatedAt: -1 }).limit(50).exec();
  }

  /** Finds a chat only when it belongs to the supplied user. */
  async findByIdForUser(chatId: string, userId: string) {
    return ChatModel.findOne({ _id: chatId, userId }).exec();
  }

  /** Updates a chat title. */
  async updateTitle(chatId: string, title: string) {
    return ChatModel.findByIdAndUpdate(chatId, { $set: { title } }, { new: true }).exec();
  }

  /** Updates the chat's most-recent activity timestamp. */
  async touch(chatId: string): Promise<void> {
    await ChatModel.updateOne({ _id: chatId }, { $set: { updatedAt: new Date() } }).exec();
  }
}

/** Shared chat persistence adapter. */
export const chatDAO = new ChatDAO();
