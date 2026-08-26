import { useState } from 'react';
import { format } from 'date-fns';
import { Check, CheckCheck, Clock, AlertTriangle, MapPin, FileText, Bot, Download, Eye, EyeOff } from 'lucide-react';
import { mediaUrl } from '../utils/media';
import LinkPreviewCard, { extractFirstUrl } from './LinkPreviewCard';

function StatusIcon({ status }) {
  if (status === 'sending') return <Clock size={12} className="text-white/60" />;
  if (status === 'sent') return <Check size={13} className="text-white/70" />;
  if (status === 'delivered') return <CheckCheck size={13} className="text-white/70" />;
  if (status === 'read') return <CheckCheck size={13} className="text-sky-300" />;
  if (status === 'failed') return <AlertTriangle size={12} className="text-danger-100" />;
  return null;
}

// Formats supported by an inline iframe preview (browsers render PDFs natively;
// Office formats are previewed via Google's public viewer, which requires the
// file to be reachable at a public URL — works once deployed, not on localhost).
const OFFICE_PREVIEW_MIMES = [
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
];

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
          <MessageContent message={message} isOutbound={isOutbound} />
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

function MessageContent({ message, isOutbound }) {
  switch (message.type) {
    case 'text': {
      const url = extractFirstUrl(message.text);
      return (
        <div>
          <span className="whitespace-pre-wrap break-words">{message.text}</span>
          {url && <LinkPreviewCard url={url} />}
        </div>
      );
    }

    case 'image':
      return (
        <div>
          {message.media?.url && (
            <img src={mediaUrl(message.media.url)} alt="" className="rounded-lg max-w-full mb-1" loading="lazy" />
          )}
          {message.media?.caption && <span>{message.media.caption}</span>}
          {!message.media?.url && <em className="text-xs opacity-70">Image unavailable</em>}
        </div>
      );

    case 'sticker':
      return message.media?.url ? (
        <img src={mediaUrl(message.media.url)} alt="Sticker" className="w-28 h-28 object-contain" loading="lazy" />
      ) : (
        <em className="text-xs opacity-70">Sticker unavailable</em>
      );

    case 'video':
      return message.media?.url ? (
        <video src={mediaUrl(message.media.url)} controls className="rounded-lg max-w-full" />
      ) : (
        <em className="text-xs opacity-70">Video unavailable</em>
      );

    case 'audio':
      return message.media?.url ? (
        <audio src={mediaUrl(message.media.url)} controls className="max-w-full" />
      ) : (
        <em className="text-xs opacity-70">Voice message unavailable</em>
      );

    case 'document':
      return <DocumentPreview media={message.media} isOutbound={isOutbound} />;

    case 'location':
      return (
        <div className="flex items-center gap-2">
          <MapPin size={16} />
          <span>{message.location?.name || 'Shared location'}</span>
        </div>
      );

    case 'interactive':
      return <InteractiveContent message={message} />;

    case 'template':
      return (
        <div>
          {message.media?.url && <img src={mediaUrl(message.media.url)} alt="" className="rounded-lg max-w-full mb-1" />}
          <span className="whitespace-pre-wrap break-words">{message.text}</span>
        </div>
      );

    default:
      return <span className="italic opacity-70">Unsupported message type: {message.type}</span>;
  }
}

function InteractiveContent({ message }) {
  const buttons = message.interactive?.buttons || [];
  return (
    <div>
      {message.media?.url && <img src={mediaUrl(message.media.url)} alt="" className="rounded-lg max-w-full mb-1.5" />}
      <span className="whitespace-pre-wrap break-words">{message.text || message.interactive?.body}</span>
      {buttons.length > 0 && (
        <div className="flex flex-col gap-1 mt-2 -mx-1">
          {buttons.map((b, i) => (
            <div key={i} className="text-center text-xs font-medium py-1.5 rounded-lg border border-current/20">
              {b.title}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DocumentPreview({ media, isOutbound }) {
  const [expanded, setExpanded] = useState(false);
  if (!media?.url) {
    return (
      <div className="flex items-center gap-2">
        <FileText size={16} />
        <span>{media?.filename || 'Document unavailable'}</span>
      </div>
    );
  }

  const url = mediaUrl(media.url);
  const isPdf = media.mimeType === 'application/pdf';
  const isOffice = OFFICE_PREVIEW_MIMES.includes(media.mimeType);
  const canPreview = isPdf || isOffice;
  const previewSrc = isPdf ? url : `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;

  return (
    <div>
      <div className="flex items-center gap-2">
        <FileText size={16} className="shrink-0" />
        <span className="truncate flex-1">{media.filename || 'Document'}</span>
        <a
          href={url}
          download
          className={`shrink-0 hover:opacity-70 ${isOutbound ? 'text-white' : 'text-ink-600 dark:text-ink-100/60'}`}
          title="Download"
        >
          <Download size={15} />
        </a>
        {canPreview && (
          <button
            onClick={() => setExpanded((e) => !e)}
            className={`shrink-0 hover:opacity-70 ${isOutbound ? 'text-white' : 'text-ink-600 dark:text-ink-100/60'}`}
            title={expanded ? 'Hide preview' : 'Preview'}
          >
            {expanded ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        )}
      </div>
      {expanded && canPreview && (
        <iframe
          src={previewSrc}
          title={media.filename || 'Document preview'}
          className="w-full h-72 rounded-lg mt-2 border border-current/10 bg-white"
        />
      )}
    </div>
  );
}
