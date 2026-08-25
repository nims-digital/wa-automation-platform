import { X, MessageCircle, MessageSquarePlus, Copy } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function PhoneActionMenu({ open, phoneNumber, hasConversation, onClose, onOpenConversation, onSendNew }) {
  const toast = useToast();
  if (!open) return null;

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(phoneNumber);
      toast.success('Number copied.');
    } catch {
      toast.error('Could not copy — copy it manually.');
    }
  };

  return (
    <div className="fixed inset-0 bg-ink-950/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white dark:bg-ink-900 rounded-xl w-full max-w-xs shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-ink-100 dark:border-ink-800">
          <div className="font-display text-base text-ink-900 dark:text-ink-50">Chat with {phoneNumber}</div>
          <button onClick={onClose} className="text-ink-600 dark:text-ink-100/60 hover:text-ink-900 dark:hover:text-ink-50">
            <X size={17} />
          </button>
        </div>
        <div className="p-2">
          {hasConversation && (
            <ActionRow icon={MessageCircle} label="Open conversation" onClick={onOpenConversation} />
          )}
          <ActionRow icon={MessageSquarePlus} label="Send a new message" onClick={onSendNew} />
          <ActionRow icon={Copy} label="Copy number" onClick={copyNumber} />
        </div>
      </div>
    </div>
  );
}

function ActionRow({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-ink-900 dark:text-ink-50 hover:bg-ink-50 dark:hover:bg-ink-800/60 transition-colors"
    >
      <Icon size={16} className="text-ink-600 dark:text-ink-100/60" />
      {label}
    </button>
  );
}
