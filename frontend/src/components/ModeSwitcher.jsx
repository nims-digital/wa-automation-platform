import { Bot, UserRound } from 'lucide-react';

// The emotional center of the app: an unmistakable, tactile toggle between
// AI and Human modes. Styled as two overlapping medallions rather than a
// generic switch, so the current mode reads instantly across the whole UI.
export default function ModeSwitcher({ mode, onChange, size = 'md', disabled = false }) {
  const isAI = mode === 'AI';
  const dims = size === 'sm' ? 'h-7 text-xs' : 'h-9 text-sm';

  return (
    <div
      className={`inline-flex ${dims} rounded-full border p-0.5 select-none ${
        isAI ? 'border-sage-300 bg-sage-50' : 'border-brass-300 bg-brass-50'
      } ${disabled ? 'opacity-60' : ''}`}
      role="group"
      aria-label="Conversation mode"
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange?.('AI')}
        className={`flex items-center gap-1.5 rounded-full px-3 font-medium transition-colors ${
          isAI ? 'bg-sage-600 text-white shadow-sm' : 'text-sage-700 hover:bg-sage-100'
        }`}
      >
        <Bot size={size === 'sm' ? 12 : 14} />
        AI
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange?.('HUMAN')}
        className={`flex items-center gap-1.5 rounded-full px-3 font-medium transition-colors ${
          !isAI ? 'bg-brass-600 text-white shadow-sm' : 'text-brass-700 hover:bg-brass-100'
        }`}
      >
        <UserRound size={size === 'sm' ? 12 : 14} />
        Human
      </button>
    </div>
  );
}
