import React, { useState } from 'react';
import type { Message, Program } from '../../../../shared/types/index.js';

interface MessagePanelProps {
  selectedProgram: Program | null;
  onSendMessage: (toId: string, content: string) => void;
}

export const MessagePanel: React.FC<MessagePanelProps> = ({
  selectedProgram,
  onSendMessage,
}) => {
  const [messageContent, setMessageContent] = useState('');
  const [showInbox, setShowInbox] = useState(true);

  if (!selectedProgram) {
    return (
      <div className="message-panel">
        <div className="panel-header">
          <h3>Messages</h3>
        </div>
        <div className="panel-body">
          <p className="empty-state">Select a program to view messages</p>
        </div>
      </div>
    );
  }

  const inbox = selectedProgram.mailbox.inbox;
  const outbox = selectedProgram.mailbox.outbox;
  const unreadCount = inbox.filter((msg) => !msg.read).length;

  const handleSendMessage = () => {
    if (messageContent.trim()) {
      onSendMessage(selectedProgram.id, messageContent.trim());
      setMessageContent('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return `${seconds}s ago`;
  };

  const getMessageTypeColor = (type: string) => {
    switch (type) {
      case 'user_command':
        return 'message-user';
      case 'request_alliance':
        return 'message-alliance';
      case 'compete_challenge':
        return 'message-challenge';
      case 'share_resource_info':
        return 'message-info';
      case 'warn_danger':
        return 'message-warning';
      default:
        return 'message-default';
    }
  };

  const renderMessage = (msg: Message, isInbox: boolean) => {
    const typeClass = getMessageTypeColor(msg.type);
    const unreadClass = !msg.read && isInbox ? 'message-unread' : '';
    const priorityClass = msg.priority > 0.7 ? 'message-high-priority' : '';

    return (
      <div
        key={msg.id}
        className={`message ${typeClass} ${unreadClass} ${priorityClass}`}
      >
        <div className="message-header">
          <span className="message-type">{msg.type.replace(/_/g, ' ')}</span>
          <span className="message-time">{formatTimestamp(msg.timestamp)}</span>
        </div>
        <div className="message-from">
          {isInbox ? `From: ${msg.fromId === 'user' ? 'You' : msg.fromId.slice(0, 8)}` : `To: ${msg.toId.slice(0, 8)}`}
        </div>
        <div className="message-content">{msg.content}</div>
        <div className="message-footer">
          {msg.priority > 0.7 && <span className="priority-badge">High Priority</span>}
          {!msg.read && isInbox && <span className="unread-badge">Unread</span>}
          {msg.responded && <span className="responded-badge">Responded</span>}
        </div>
      </div>
    );
  };

  return (
    <div className="message-panel">
      <div className="panel-header">
        <h3>Messages - {selectedProgram.name}</h3>
        {unreadCount > 0 && (
          <span className="unread-count">{unreadCount} unread</span>
        )}
      </div>

      <div className="message-tabs">
        <button
          className={`tab ${showInbox ? 'active' : ''}`}
          onClick={() => setShowInbox(true)}
        >
          Inbox ({inbox.length})
        </button>
        <button
          className={`tab ${!showInbox ? 'active' : ''}`}
          onClick={() => setShowInbox(false)}
        >
          Outbox ({outbox.length})
        </button>
      </div>

      <div className="message-list">
        {showInbox ? (
          inbox.length > 0 ? (
            inbox
              .slice()
              .sort((a, b) => b.timestamp - a.timestamp)
              .map((msg) => renderMessage(msg, true))
          ) : (
            <p className="empty-state">No messages received</p>
          )
        ) : outbox.length > 0 ? (
          outbox
            .slice()
            .sort((a, b) => b.timestamp - a.timestamp)
            .map((msg) => renderMessage(msg, false))
        ) : (
          <p className="empty-state">No messages sent</p>
        )}
      </div>

      <div className="message-compose">
        <textarea
          value={messageContent}
          onChange={(e) => setMessageContent(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={`Send a command to ${selectedProgram.name}...`}
          rows={3}
          maxLength={500}
        />
        <button
          onClick={handleSendMessage}
          disabled={!messageContent.trim()}
          className="send-button"
        >
          Send Message
        </button>
      </div>
    </div>
  );
};
