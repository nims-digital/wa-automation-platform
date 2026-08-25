import { format } from 'date-fns';
import { Check, CheckCheck, Clock, AlertTriangle, MapPin, FileText, Bot } from 'lucide-react';

function StatusIcon({ status }) {
  if (status === 'sending') return <Clock size={12} className="text-white/60" />;
  if (status === 'sent') return <Check size={13} className="text-white/70" />;
  if (status === 'delivered') return <CheckCheck size={13} className="text-white/70" />;
  if (status === 'read') return <CheckCheck size={13} className="text-sky-300" />;
  if (status === 'failed') return <AlertTriangle size={12} className="text-danger-100" />;
  return null;
}

export default function MessageBubble({ message }) {
  const isOutbound = message.direction === 'outbound';
  const isAI = message.origin === 'ai';

  return (
    <div className={`flex ${isOutbound ? 'justify-end' : 'justify-start'} px-4`}>
      <div className={`max-w-[65%] flex flex-col ${isOutbound ? 'items-end' : 'items-start'}`}>
        {isAI && (
          <div className="flex items-center gap-1 text-[10px] text-sage-600 mb-1 font-medium">
            <Bot size={11} /> AI Agent
          </div>
        )}
        <div
          className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm ${
            isOutbound
              ? isAI
                ? 'bg-sage-600 text-white rounded-br-sm'
                : 'bg-ink-900 text-white rounded-br-sm'
              : 'bg-white dark:bg-ink-900 border border-ink-100 dark:border-ink-800 text-ink-900 dark:text-ink-50 rounded-bl-sm'
          }`}
        >
          <MessageContent message={message} />
        </div>
        <div className={`flex items-center gap-1 mt-1 text-[10px] text-ink-600 dark:text-ink-100/60 ${isOutbound ? 'flex-row-reverse' : ''}`}>
          <span>{format(new Date(message.createdAt), 'h:mm a')}</span>
          {isOutbound && <StatusIcon status={message.status} />}
        </div>
        {message.status === 'failed' && message.errorDetail && (
          <div className="text-[10px] text-danger-500 mt-0.5 max-w-[220px]">{message.errorDetail}</div>
        )}
      </div>
    </div>
  );
}

function MessageContent({ message }) {
  switch (message.type) {
    case 'text':
      return <span className="whitespace-pre-wrap break-words">{message.text}</span>;
    case 'image':
      return (
        <div>
          {message.media?.url && <img src={message.media.url} alt="" className="rounded-lg max-w-full mb-1" />}
          {message.media?.caption && <span>{message.media.caption}</span>}
        </div>
      );
    case 'video':
      return message.media?.url ? <video src={message.media.url} controls className="rounded-lg max-w-full" /> : <em>Video</em>;
    case 'audio':
      return message.media?.url ? <audio src={message.media.url} controls /> : <em>Voice message</em>;
    case 'document':
      return (
        <div className="flex items-center gap-2">
          <FileText size={16} />
          <span>{message.media?.filename || 'Document'}</span>
        </div>
      );
    case 'location':
      return (
        <div className="flex items-center gap-2">
          <MapPin size={16} />
          <span>{message.location?.name || 'Shared location'}</span>
        </div>
      );
    case 'interactive':
      return <span>{message.text || 'Interactive message'}</span>;
    default:
      return <span className="italic text-ink-600 dark:text-ink-100/60">Unsupported message type: {message.type}</span>;
  }
}
