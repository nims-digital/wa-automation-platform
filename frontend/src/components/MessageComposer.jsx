import { useRef, useState } from 'react';
import { Paperclip, Send, Sparkles, Mic, Square, Trash2, LayoutList, FileText, ImagePlus, X } from 'lucide-react';

export default function MessageComposer({
  onSendText,
  onSendMedia,
  onSendButtons,
  onSendTemplate,
  aiMode,
  aiSuggestion,
  onAcceptSuggestion,
  onDismissSuggestion,
  sending,
}) {
  const [text, setText] = useState('');
  const fileInputRef = useRef(null);

  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordedUrl, setRecordedUrl] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const [showButtonsModal, setShowButtonsModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const submit = () => {
    if (!text.trim()) return;
    onSendText(text.trim());
    setText('');
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file) onSendMedia(file);
    e.target.value = '';
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      alert('Microphone access is required to record a voice message.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const discardRecording = () => {
    setRecordedBlob(null);
    setRecordedUrl(null);
  };

  const sendRecording = () => {
    if (!recordedBlob) return;
    const file = new File([recordedBlob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
    onSendMedia(file);
    discardRecording();
  };

  return (
    <div className="border-t border-ink-100 dark:border-ink-800 bg-white dark:bg-ink-900">
      {aiSuggestion && (
        <div className="mx-3 mt-3 p-3 rounded-lg bg-sage-50 border border-sage-200 flex items-start gap-2">
          <Sparkles size={15} className="text-sage-600 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-medium text-sage-700 mb-1">AI suggested reply</div>
            <p className="text-sm text-ink-900 dark:text-ink-50">{aiSuggestion}</p>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => onAcceptSuggestion(aiSuggestion)}
                className="text-xs bg-sage-600 text-white px-2.5 py-1 rounded-md hover:bg-sage-700"
              >
                Send
              </button>
              <button
                onClick={() => setText(aiSuggestion)}
                className="text-xs border border-sage-300 text-sage-700 px-2.5 py-1 rounded-md hover:bg-sage-100"
              >
                Edit
              </button>
              <button onClick={onDismissSuggestion} className="text-xs text-ink-600 dark:text-ink-100/60 px-2.5 py-1 hover:text-ink-900 dark:hover:text-ink-50">
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {recordedUrl && (
        <div className="mx-3 mt-3 p-2.5 rounded-lg bg-ink-50 dark:bg-ink-800/60 border border-ink-100 dark:border-ink-800 flex items-center gap-2.5">
          <audio src={recordedUrl} controls className="flex-1 h-8" />
          <button onClick={discardRecording} className="text-ink-600 dark:text-ink-100/60 hover:text-danger-500" title="Discard">
            <Trash2 size={16} />
          </button>
          <button onClick={sendRecording} className="w-8 h-8 rounded-full bg-ink-900 text-white flex items-center justify-center hover:bg-ink-800">
            <Send size={14} />
          </button>
        </div>
      )}

      <div className="p-3 flex items-end gap-1.5">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={aiMode || recording}
          className="w-9 h-9 rounded-full flex items-center justify-center text-ink-600 dark:text-ink-100/60 hover:bg-ink-50 dark:hover:bg-ink-800/60 shrink-0 disabled:opacity-40"
          title="Attach file"
        >
          <Paperclip size={18} />
        </button>
        <input ref={fileInputRef} type="file" className="hidden" onChange={handleFile} />

        <button
          onClick={() => setShowButtonsModal(true)}
          disabled={aiMode || recording}
          className="w-9 h-9 rounded-full flex items-center justify-center text-ink-600 dark:text-ink-100/60 hover:bg-ink-50 dark:hover:bg-ink-800/60 shrink-0 disabled:opacity-40"
          title="Send interactive buttons"
        >
          <LayoutList size={18} />
        </button>

        <button
          onClick={() => setShowTemplateModal(true)}
          disabled={aiMode || recording}
          className="w-9 h-9 rounded-full flex items-center justify-center text-ink-600 dark:text-ink-100/60 hover:bg-ink-50 dark:hover:bg-ink-800/60 shrink-0 disabled:opacity-40"
          title="Send approved template"
        >
          <FileText size={18} />
        </button>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={
            aiMode
              ? 'Switch to Human mode to reply manually…'
              : recording
              ? 'Recording voice message…'
              : 'Type a message — Enter to send, Shift+Enter for a new line'
          }
          disabled={aiMode || recording}
          className="flex-1 resize-none input py-2.5 max-h-32 disabled:bg-ink-50 dark:disabled:bg-ink-800/60 disabled:text-ink-600 dark:disabled:text-ink-100/60"
        />

        {text.trim() ? (
          <button
            onClick={submit}
            disabled={aiMode || sending}
            className="w-9 h-9 rounded-full bg-ink-900 text-white flex items-center justify-center hover:bg-ink-800 disabled:opacity-40 shrink-0"
          >
            <Send size={16} />
          </button>
        ) : (
          <button
            onClick={recording ? stopRecording : startRecording}
            disabled={aiMode}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 ${
              recording ? 'bg-danger-500 text-white animate-pulse' : 'bg-ink-900 text-white hover:bg-ink-800'
            }`}
            title={recording ? 'Stop recording' : 'Record voice message'}
          >
            {recording ? <Square size={14} /> : <Mic size={16} />}
          </button>
        )}
      </div>

      {showButtonsModal && <ButtonsModal onClose={() => setShowButtonsModal(false)} onSend={onSendButtons} />}
      {showTemplateModal && <TemplateModal onClose={() => setShowTemplateModal(false)} onSend={onSendTemplate} />}
    </div>
  );
}

function ButtonsModal({ onClose, onSend }) {
  const [bodyText, setBodyText] = useState('');
  const [buttons, setButtons] = useState([{ id: 'btn_1', title: '' }]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const imageInputRef = useRef(null);

  const updateButton = (i, title) => setButtons((b) => b.map((btn, idx) => (idx === i ? { ...btn, title } : btn)));
  const addButton = () => buttons.length < 3 && setButtons((b) => [...b, { id: `btn_${b.length + 1}`, title: '' }]);
  const removeButton = (i) => setButtons((b) => b.filter((_, idx) => idx !== i));

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreviewUrl('');
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const submit = () => {
    const valid = buttons.filter((b) => b.title.trim());
    if (!bodyText.trim() || valid.length === 0) return;
    onSend(bodyText.trim(), valid, imageFile);
    onClose();
  };

  return (
    <Modal title="Send interactive buttons" onClose={onClose}>
      <label className="block mb-3">
        <span className="block text-xs font-medium text-ink-700 mb-1.5">Header image (optional)</span>
        {imagePreviewUrl ? (
          <div className="relative inline-block">
            <img src={imagePreviewUrl} alt="" className="rounded-lg max-h-28" />
            <button
              onClick={removeImage}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-ink-900 text-white flex items-center justify-center"
            >
              <X size={11} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="flex items-center gap-2 text-xs text-ink-600 dark:text-ink-100/60 border border-dashed border-ink-100 dark:border-ink-800 rounded-lg px-3 py-2.5 w-full hover:bg-ink-50 dark:hover:bg-ink-800/40"
          >
            <ImagePlus size={15} />
            Add an image
          </button>
        )}
        <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleImageChange} />
      </label>

      <label className="block mb-3">
        <span className="block text-xs font-medium text-ink-700 mb-1.5">Body text</span>
        <textarea value={bodyText} onChange={(e) => setBodyText(e.target.value)} rows={2} className="input" placeholder="How can we help?" />
      </label>
      <span className="block text-xs font-medium text-ink-700 mb-1.5">Buttons (max 3, per Meta's API limit)</span>
      <div className="space-y-2">
        {buttons.map((b, i) => (
          <div key={b.id} className="flex gap-2">
            <input value={b.title} onChange={(e) => updateButton(i, e.target.value)} className="input" placeholder={`Button ${i + 1} title`} />
            {buttons.length > 1 && (
              <button onClick={() => removeButton(i)} className="text-ink-600 dark:text-ink-100/60 hover:text-danger-500 px-2">
                ×
              </button>
            )}
          </div>
        ))}
      </div>
      {buttons.length < 3 && (
        <button onClick={addButton} className="text-xs text-brass-600 mt-2 hover:underline">
          + Add another button
        </button>
      )}
      <button onClick={submit} className="btn-primary w-full mt-4">
        Send buttons
      </button>
    </Modal>
  );
}

function TemplateModal({ onClose, onSend }) {
  const [templateName, setTemplateName] = useState('');
  const [languageCode, setLanguageCode] = useState('en_US');

  const submit = () => {
    if (!templateName.trim()) return;
    onSend(templateName.trim(), languageCode.trim());
    onClose();
  };

  return (
    <Modal title="Send an approved template" onClose={onClose}>
      <p className="text-xs text-ink-600 dark:text-ink-100/60 mb-3">
        Templates must already be approved by Meta. Check the <span className="font-medium text-ink-900 dark:text-ink-50">Templates</span> page for exact names and
        language codes.
      </p>
      <label className="block mb-3">
        <span className="block text-xs font-medium text-ink-700 mb-1.5">Template name</span>
        <input value={templateName} onChange={(e) => setTemplateName(e.target.value)} className="input" placeholder="order_confirmation" />
      </label>
      <label className="block">
        <span className="block text-xs font-medium text-ink-700 mb-1.5">Language code</span>
        <input value={languageCode} onChange={(e) => setLanguageCode(e.target.value)} className="input" placeholder="en_US" />
      </label>
      <button onClick={submit} className="btn-primary w-full mt-4">
        Send template
      </button>
    </Modal>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-ink-950/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white dark:bg-ink-900 rounded-xl p-5 w-full max-w-sm shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="font-display text-base text-ink-900 dark:text-ink-50 mb-3">{title}</div>
        {children}
      </div>
    </div>
  );
}
