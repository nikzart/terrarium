import { Router, Request, Response } from 'express';
import { orchestrator } from '../../core/orchestrator.js';
import type { MessageType } from '../../../../shared/types/index.js';

const router = Router();

// Get all messages for a program
router.get('/programs/:programId/messages', (req: Request, res: Response) => {
  try {
    const { programId } = req.params;
    const program = orchestrator.getProgram(programId);

    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }

    res.json({
      inbox: program.mailbox.inbox,
      outbox: program.mailbox.outbox,
      unreadCount: program.getUnreadMessages().length,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get unread messages for a program
router.get('/programs/:programId/messages/unread', (req: Request, res: Response) => {
  try {
    const { programId } = req.params;
    const program = orchestrator.getProgram(programId);

    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }

    res.json({
      messages: program.getUnreadMessages(),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Send message from one program to another
router.post('/programs/:fromId/messages', (req: Request, res: Response) => {
  try {
    const { fromId } = req.params;
    const { toId, type, content, priority = 0.5 } = req.body;

    if (!toId || !type || !content) {
      return res.status(400).json({
        error: 'Missing required fields: toId, type, content',
      });
    }

    const success = orchestrator.sendMessage(
      fromId,
      toId,
      type as MessageType,
      content,
      priority
    );

    if (!success) {
      return res.status(404).json({ error: 'Program not found' });
    }

    res.json({ success: true, message: 'Message sent successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Send user message to a program
router.post('/user/messages', (req: Request, res: Response) => {
  try {
    const { toId, content } = req.body;

    if (!toId || !content) {
      return res.status(400).json({
        error: 'Missing required fields: toId, content',
      });
    }

    const success = orchestrator.sendUserMessage(toId, content);

    if (!success) {
      return res.status(404).json({ error: 'Program not found' });
    }

    res.json({ success: true, message: 'User message sent successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Mark message as read
router.patch('/programs/:programId/messages/:messageId/read', (req: Request, res: Response) => {
  try {
    const { programId, messageId } = req.params;
    const program = orchestrator.getProgram(programId);

    if (!program) {
      return res.status(404).json({ error: 'Program not found' });
    }

    const success = program.markMessageAsRead(messageId);

    if (!success) {
      return res.status(404).json({ error: 'Message not found' });
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get message statistics
router.get('/messages/stats', (req: Request, res: Response) => {
  try {
    const programs = orchestrator.getAllPrograms();

    let totalMessages = 0;
    let totalUnread = 0;
    let messagesByType: { [key: string]: number } = {};

    programs.forEach((program) => {
      totalMessages += program.mailbox.inbox.length + program.mailbox.outbox.length;
      totalUnread += program.getUnreadMessages().length;

      program.mailbox.inbox.forEach((msg) => {
        messagesByType[msg.type] = (messagesByType[msg.type] || 0) + 1;
      });
    });

    res.json({
      totalMessages,
      totalUnread,
      messagesByType,
      activePrograms: programs.length,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
