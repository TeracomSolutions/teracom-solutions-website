import { NextResponse } from 'next/server';
import { z } from 'zod';

import { withAdminSession } from '@/lib/adminApi';
import { assistantChat } from '@/lib/api/adminAssistant';
import { MAX_MESSAGE_CHARS } from '@/lib/attachments';

// The assistant may call several tools before answering, so this route is
// allowed to run longer than the default.
export const maxDuration = 60;

const Attachment = z.object({ kind: z.enum(['image', 'pdf', 'text', 'sheet']), name: z.string().min(1).max(200), mediaType: z.string().max(100).optional(), data: z.string().max(6100000).optional(), text: z.string().max(60000).optional() });
const ChatRequest = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(MAX_MESSAGE_CHARS), attachments: z.array(Attachment).max(6).optional() }))
    .min(1)
    .max(24),
  voice: z.boolean().optional(),
  chat_id: z.string().uuid().nullable().optional(),
  page: z.string().max(300).regex(/^\/admin[\w\-/[\]]*$/).optional(),
});

export const POST = withAdminSession(async ({ req, token }) => {
  const body = await req.json().catch(() => null);
  const parsed = ChatRequest.safeParse(body);
  if (!parsed.success) {
    const newest = Array.isArray(body?.messages) ? body.messages[body.messages.length - 1]?.content : null;
    if (typeof newest === 'string' && newest.length > MAX_MESSAGE_CHARS) {
      return NextResponse.json({ error: 'That message is too long. Keep it under 8,000 characters, or attach it as a file.' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Type a message first.' }, { status: 400 });
  }
  return NextResponse.json(await assistantChat(token, parsed.data.messages, parsed.data.voice === true, parsed.data.chat_id || null, parsed.data.page || null));
}, { fallback: 'The assistant did not answer in time. Try a shorter request.' });
