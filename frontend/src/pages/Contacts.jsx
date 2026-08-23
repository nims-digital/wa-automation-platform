import { useEffect, useState } from 'react';
import { contactsApi } from '../api/resources';
import { Search, Users2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, EmptyState, Badge } from '../components/ui';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export default function Contacts() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const limit = 20;
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      contactsApi
        .list({ search, page, limit })
        .then((res) => {
          setItems(res.items);
          setTotal(res.total);
        })
        .finally(() => setLoading(false));
    }, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [search, page]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-600" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name or phone number…"
            className="input pl-8 text-sm"
          />
        </div>
        <div className="text-xs text-ink-600">{total} contact{total === 1 ? '' : 's'}</div>
      </div>

      <Card>
        {loading ? (
          <div className="p-6 text-sm text-ink-600">Loading contacts…</div>
        ) : items.length === 0 ? (
          <EmptyState icon={Users2} title="No contacts yet" description="Contacts appear automatically as customers message you on WhatsApp." />
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-ink-600 border-b border-ink-100">
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Tags</th>
                <th className="px-4 py-3 font-medium">Messages</th>
                <th className="px-4 py-3 font-medium">Last interaction</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr
                  key={c._id}
                  onClick={() => navigate(`/inbox?contact=${c._id}`)}
                  className="border-b border-ink-50 hover:bg-ink-50 cursor-pointer"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-ink-900 text-white flex items-center justify-center text-xs font-medium">
                        {(c.displayName || c.phoneNumber || '?').slice(0, 1).toUpperCase()}
                      </div>
                      <span className="font-medium text-ink-900">{c.displayName || 'Unnamed'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-600">{c.phoneNumber}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(c.tags || []).slice(0, 3).map((t) => (
                        <Badge key={t} tone="brass">{t}</Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-ink-600">{c.totalMessages}</td>
                  <td className="px-4 py-3 text-ink-600">{c.lastInteractionAt ? format(new Date(c.lastInteractionAt), 'MMM d, yyyy') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="w-8 h-8 rounded-lg border border-ink-100 flex items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="text-xs text-ink-600">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="w-8 h-8 rounded-lg border border-ink-100 flex items-center justify-center disabled:opacity-40"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}