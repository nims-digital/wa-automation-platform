import { useState } from 'react';
import { format } from 'date-fns';
import { Tag, Plus, X } from 'lucide-react';
import { Badge } from './ui';
import { contactsApi } from '../api/resources';

const AVAILABLE_TAGS = ['New Lead', 'Admission', 'Fee Query', 'Parent', 'Student', 'Follow-up', 'Important', 'Human Required', 'Resolved'];

export default function ContactPanel({ contact, onContactUpdated }) {
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  if (!contact) {
    return <div className="hidden md:block w-72 shrink-0 border-l border-ink-100 dark:border-ink-800 bg-white dark:bg-ink-900" />;
  }

  const toggleTag = async (tag) => {
    const tags = contact.tags?.includes(tag) ? contact.tags.filter((t) => t !== tag) : [...(contact.tags || []), tag];
    const { contact: updated } = await contactsApi.update(contact._id, { tags });
    onContactUpdated(updated);
  };

  const addNote = async () => {
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      const { contact: updated } = await contactsApi.addNote(contact._id, noteText.trim());
      onContactUpdated(updated);
      setNoteText('');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <div className="w-full md:w-72 shrink-0 border-l border-ink-100 dark:border-ink-800 bg-white dark:bg-ink-900 h-full overflow-y-auto">
      <div className="p-5 border-b border-ink-100 dark:border-ink-800 text-center">
        <div className="w-14 h-14 rounded-full bg-ink-900 text-white flex items-center justify-center text-lg font-medium mx-auto mb-2">
          {(contact.displayName || contact.phoneNumber || '?').slice(0, 1).toUpperCase()}
        </div>
        <div className="font-display text-base text-ink-900 dark:text-ink-50">{contact.displayName || 'Unnamed contact'}</div>
        <div className="text-xs text-ink-600 dark:text-ink-100/60">{contact.phoneNumber}</div>
      </div>

      <Section title="Details">
        <Row label="WhatsApp ID" value={contact.waId} />
        <Row label="First interaction" value={contact.firstInteractionAt ? format(new Date(contact.firstInteractionAt), 'MMM d, yyyy') : '—'} />
        <Row label="Last interaction" value={contact.lastInteractionAt ? format(new Date(contact.lastInteractionAt), 'MMM d, yyyy') : '—'} />
        <Row label="Total messages" value={contact.totalMessages ?? 0} />
      </Section>

      <Section title="Tags">
        <div className="flex flex-wrap gap-1.5">
          {AVAILABLE_TAGS.map((tag) => {
            const active = contact.tags?.includes(tag);
            return (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`text-[11px] px-2 py-1 rounded-full border flex items-center gap-1 transition-colors ${
                  active ? 'bg-brass-600 text-white border-brass-600' : 'text-ink-600 dark:text-ink-100/60 border-ink-100 dark:border-ink-800 hover:bg-ink-50 dark:hover:bg-ink-800/60'
                }`}
              >
                <Tag size={10} />
                {tag}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Internal notes">
        <p className="text-[11px] text-ink-600 dark:text-ink-100/60 mb-2">Notes are never sent to WhatsApp.</p>
        <div className="space-y-2 mb-3">
          {contact.notes?.slice().reverse().map((n, i) => (
            <div key={i} className="text-xs bg-ink-50 dark:bg-ink-800/60 rounded-lg p-2.5">
              <p className="text-ink-900 dark:text-ink-50">{n.text}</p>
              <p className="text-[10px] text-ink-600 dark:text-ink-100/60 mt-1">{n.createdAt ? format(new Date(n.createdAt), 'MMM d, h:mm a') : ''}</p>
            </div>
          ))}
          {!contact.notes?.length && <p className="text-xs text-ink-600 dark:text-ink-100/60 italic">No notes yet.</p>}
        </div>
        <div className="flex gap-1.5">
          <input
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Add a note…"
            className="input text-xs py-1.5"
          />
          <button
            onClick={addNote}
            disabled={savingNote || !noteText.trim()}
            className="shrink-0 w-8 h-8 rounded-lg bg-ink-900 text-white flex items-center justify-center disabled:opacity-40"
          >
            <Plus size={14} />
          </button>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="p-5 border-b border-ink-100 dark:border-ink-800">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-ink-600 dark:text-ink-100/60 mb-2.5">{title}</div>
      {children}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between text-xs py-1">
      <span className="text-ink-600 dark:text-ink-100/60">{label}</span>
      <span className="text-ink-900 dark:text-ink-50 font-medium truncate max-w-[140px]" title={String(value)}>
        {value}
      </span>
    </div>
  );
}

