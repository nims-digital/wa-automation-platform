import { useEffect, useState } from 'react';
import { Link2 } from 'lucide-react';
import { linkPreviewApi } from '../api/resources';

const URL_REGEX = /https?:\/\/[^\s<>"']+/i;

export function extractFirstUrl(text) {
  return text?.match(URL_REGEX)?.[0] || null;
}

export default function LinkPreviewCard({ url }) {
  const [preview, setPreview] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPreview(null);
    setFailed(false);
    linkPreviewApi
      .get(url)
      .then((r) => {
        if (!cancelled) setPreview(r.preview);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (failed || (!preview?.title && !preview?.image)) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block mt-2 rounded-lg overflow-hidden border border-ink-100 dark:border-ink-800 bg-ink-50 dark:bg-ink-800/40 hover:opacity-90 transition-opacity"
    >
      {preview?.image && (
        <img src={preview.image} alt="" className="w-full max-h-40 object-cover" loading="lazy" />
      )}
      <div className="p-2.5">
        <div className="flex items-center gap-1 text-[10px] text-ink-600 dark:text-ink-100/60 mb-0.5">
          <Link2 size={10} />
          {preview?.siteName}
        </div>
        {preview?.title && <div className="text-xs font-medium text-ink-900 dark:text-ink-50 line-clamp-2">{preview.title}</div>}
        {preview?.description && (
          <div className="text-[11px] text-ink-600 dark:text-ink-100/60 line-clamp-2 mt-0.5">{preview.description}</div>
        )}
      </div>
    </a>
  );
}
