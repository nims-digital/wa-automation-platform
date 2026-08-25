import { useEffect, useMemo, useState } from 'react';
import { X, ImagePlus, Loader2, MessageSquarePlus } from 'lucide-react';
import { templatesApi, conversationsApi } from '../api/resources';
import { useToast } from '../context/ToastContext';

function bodyParamCount(template) {
  const body = template?.components?.find((c) => c.type === 'BODY');
  if (!body?.text) return 0;
  const matches = [...body.text.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
  return matches.length ? Math.max(...matches) : 0;
}

function bodyPreviewText(template) {
  return template?.components?.find((c) => c.type === 'BODY')?.text || '';
}

function hasImageHeader(template) {
  const header = template?.components?.find((c) => c.type === 'HEADER');
  return header?.format === 'IMAGE';
}

function buttonLabels(template) {
  const buttons = template?.components?.find((c) => c.type === 'BUTTONS');
  return buttons?.buttons?.map((b) => b.text) || [];
}

export default function NewChatModal({ open, onClose, initialPhone = '', initialName = '', onCreated }) {
  const toast = useToast();
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [name, setName] = useState(initialName);

  const [templates, setTemplates] = useState(null);
  const [templatesError, setTemplatesError] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [bodyValues, setBodyValues] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPhoneNumber(initialPhone);
    setName(initialName);
    setTemplateName('');
    setImageFile(null);
    setImagePreviewUrl('');
    setBodyValues([]);
    setTemplates(null);
    setTemplatesError('');

    templatesApi
      .list()
      .then((r) => setTemplates((r.items || []).filter((t) => t.status === 'APPROVED')))
      .catch((e) => setTemplatesError(e.message));
  }, [open, initialPhone, initialName]);

  const selectedTemplate = useMemo(() => templates?.find((t) => t.name === templateName), [templates, templateName]);
  const paramCount = bodyParamCount(selectedTemplate);
  const needsImage = hasImageHeader(selectedTemplate);
  const buttons = buttonLabels(selectedTemplate);

  const handleSelectTemplate = (name) => {
    setTemplateName(name);
    const t = templates?.find((tpl) => tpl.name === name);
    setBodyValues(Array(bodyParamCount(t)).fill(''));
    setImageFile(null);
    setImagePreviewUrl('');
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  const submit = async () => {
    if (!phoneNumber.trim()) return toast.error('Enter a phone number.');
    if (!templateName) return toast.error('Select a template — the first message must be an approved template.');
    if (needsImage && !imageFile) return toast.error('This template requires a header image.');

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('phoneNumber', phoneNumber.trim());
      if (name.trim()) formData.append('name', name.trim());
      formData.append('templateName', templateName);
      formData.append('languageCode', selectedTemplate.language);
      if (bodyValues.length) formData.append('bodyParams', JSON.stringify(bodyValues));
      if (imageFile) formData.append('headerImage', imageFile);

      const { conversation } = await conversationsApi.startChat(formData);
      toast.success('Message sent — chat started.');
      onCreated(conversation);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-ink-950/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-ink-900 rounded-xl w-full max-w-md shadow-xl max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100 dark:border-ink-800 sticky top-0 bg-white dark:bg-ink-900">
          <div className="flex items-center gap-2">
            <MessageSquarePlus size={18} className="text-brass-600" />
            <div className="font-display text-base text-ink-900 dark:text-ink-50">New chat</div>
          </div>
          <button onClick={onClose} className="text-ink-600 dark:text-ink-100/60 hover:text-ink-900 dark:hover:text-ink-50">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-ink-600 dark:text-ink-100/60">
            WhatsApp requires the first message to a new or inactive number to be an approved template — that's how
            you can include an image, text, and buttons together.
          </p>

          <label className="block">
            <span className="block text-xs font-medium text-ink-700 mb-1.5">Phone number</span>
            <input
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="input"
              placeholder="e.g. 923001234567 or +92 300 1234567"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-ink-700 mb-1.5">Name (optional)</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Customer name" />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-ink-700 mb-1.5">Template</span>
            {templatesError ? (
              <p className="text-xs text-danger-500">{templatesError} — check Settings → WhatsApp.</p>
            ) : templates === null ? (
              <p className="text-xs text-ink-600 dark:text-ink-100/60 flex items-center gap-1.5">
                <Loader2 size={13} className="animate-spin" /> Loading templates…
              </p>
            ) : templates.length === 0 ? (
              <p className="text-xs text-ink-600 dark:text-ink-100/60">No approved templates found. Approve one in Meta Business Manager first.</p>
            ) : (
              <select value={templateName} onChange={(e) => handleSelectTemplate(e.target.value)} className="input">
                <option value="">Select a template…</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.language})
                  </option>
                ))}
              </select>
            )}
          </label>

          {selectedTemplate && (
            <div className="rounded-lg border border-ink-100 dark:border-ink-800 bg-ink-50 dark:bg-ink-800/60 p-3 space-y-3">
              {needsImage && (
                <div>
                  <span className="block text-xs font-medium text-ink-700 mb-1.5">Header image (required by this template)</span>
                  {imagePreviewUrl ? (
                    <img src={imagePreviewUrl} alt="" className="rounded-lg max-h-32 mb-2" />
                  ) : (
                    <label className="flex items-center gap-2 text-xs text-ink-600 dark:text-ink-100/60 border border-dashed border-ink-100 dark:border-ink-800 rounded-lg px-3 py-2.5 cursor-pointer hover:bg-white dark:hover:bg-ink-900">
                      <ImagePlus size={15} />
                      Choose an image
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleImageChange} />
                    </label>
                  )}
                </div>
              )}

              {paramCount > 0 && (
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-ink-700">Body text variables</span>
                  {Array.from({ length: paramCount }).map((_, i) => (
                    <input
                      key={i}
                      value={bodyValues[i] || ''}
                      onChange={(e) => setBodyValues((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))}
                      placeholder={`Value for {{${i + 1}}}`}
                      className="input text-xs py-1.5"
                    />
                  ))}
                </div>
              )}

              <div>
                <span className="block text-xs font-medium text-ink-700 mb-1">Preview</span>
                <p className="text-xs text-ink-900 dark:text-ink-50 whitespace-pre-wrap">
                  {bodyPreviewText(selectedTemplate).replace(/\{\{(\d+)\}\}/g, (_, n) => bodyValues[n - 1] || `{{${n}}}`)}
                </p>
                {buttons.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {buttons.map((b, i) => (
                      <span key={i} className="text-[11px] px-2 py-1 rounded-full border border-ink-100 dark:border-ink-800 text-ink-700 bg-white dark:bg-ink-900">
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <button onClick={submit} disabled={submitting} className="btn-primary w-full">
            {submitting ? 'Sending…' : 'Send first message'}
          </button>
        </div>
      </div>
    </div>
  );
}
