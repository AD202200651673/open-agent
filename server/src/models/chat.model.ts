import { Schema, model } from 'mongoose';
import type { InferSchemaType, Types } from 'mongoose';

interface ChatFields {
  userId: Types.ObjectId;
  title: string;
}

const chatSchema = new Schema<ChatFields>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: 'New chat', maxlength: 80 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, record) => {
        const { _id, __v, ...data } = record;
        void __v;
        return { ...data, id: _id.toString() };
      },
    },
  },
);

/** Mongoose model for a user's conversation container. */
export const ChatModel = model('Chat', chatSchema);
export type ChatRecord = InferSchemaType<typeof chatSchema>;
