import { useCallback, useEffect, useRef, useState } from 'react';
import { conversationsApi } from '../api/resources';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import ChatList from '../components/ChatList';
import MessageBubble from '../components/MessageBubble';
import MessageComposer from '../components/MessageComposer';
import ContactPanel from '../components/ContactPanel';
import ModeSwitcher from '../components/ModeSwitcher';
import { EmptyState } from '../components/ui';
import { MessagesSquare, ChevronLeft, Info } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import NewChatModal from '../components/NewChatModal';

export default function Inbox() {
  const { socket } = useSocket();
  const toast = useToast();

  const [conversations, setConversations] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [sending, setSending] = useState(false);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'chat' | 'contact' — mobile only
  const [showNewChat, setShowNewChat] = useState(false);

  const scrollRef = useRef(null);

  const loadConversations = useCallback(() => {
    setListLoading(true);
    conversationsApi
      .list({ filter, search })
      .then((res) => setConversations(res.items))
      .catch((e) => toast.error(e.message))
      .finally(() => setListLoading(false));
  }, [filter, search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(loadConversations, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [loadConversations, search]);

  const openConversation = async (conv) => {
    setActive(conv);
    setMobileView('chat');
    setMsgLoading(true);
    setAiSuggestion(null);
    try {
      const { items } = await conversationsApi.messages(conv._id, { limit: 50 });
      setMessages(items);
      if (conv.unreadCount > 0) {
        conversationsApi.markRead(conv._id).then(() => {
          setConversations((prev) => prev.map((c) => (c._id === conv._id ? { ...c, unreadCount: 0 } : c)));
        });
      }
      setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }), 50);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setMsgLoading(false);
    }
  };

  // --- Realtime wiring ---
  useEffect(() => {
    if (!socket) return;

    const onMessageCreated = (msg) => {
      if (active && msg.conversationId === active._id) {
        setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
        setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }), 30);
        if (msg.direction === 'inbound') {
          conversationsApi.markRead(active._id).catch(() => {});
        }
      }
      loadConversations();
    };
    const onMessageUpdated = (msg) => {
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? msg : m)));
    };
    const onConversationUpdated = (conv) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === conv._id);
        return exists ? prev.map((c) => (c._id === conv._id ? { ...c, ...conv } : c)) : prev;
      });
      if (active && conv._id === active._id) setActive((prev) => ({ ...prev, ...conv }));
    };
    const onNotification = (n) => {
      if (n.type === 'handoff') toast.info(`${n.contactName} needs a human agent`);
      if (n.type === 'new_message') toast.info(`New message from ${n.contactName}`);
    };
    const onFailed = (n) => toast.error('A message failed to send.');

    socket.on('message:created', onMessageCreated);
    socket.on('message:updated', onMessageUpdated);
    socket.on('conversation:updated', onConversationUpdated);
    socket.on('notification', onNotification);
    socket.on('message:failed', onFailed);

    return () => {
      socket.off('message:created', onMessageCreated);
      socket.off('message:updated', onMessageUpdated);
      socket.off('conversation:updated', onConversationUpdated);
      socket.off('notification', onNotification);
      socket.off('message:failed', onFailed);
    };
  }, [socket, active, loadConversations]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleModeChange = async (mode) => {
    const { conversation } = await conversationsApi.update(active._id, { mode });
    setActive((prev) => ({ ...prev, ...conversation }));
    setConversations((prev) => prev.map((c) => (c._id === conversation._id ? { ...c, ...conversation } : c)));
  };

  const handleSendText = async (text) => {
    setSending(true);
    try {
      const { message } = await conversationsApi.sendText(active._id, text);
      setMessages((prev) => [...prev, message]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }), 30);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSending(false);
    }
  };

  const handleSendMedia = async (file) => {
    const type = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'document';
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    setSending(true);
    try {
      const { message } = await conversationsApi.sendMedia(active._id, formData);
      setMessages((prev) => [...prev, message]);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSending(false);
    }
  };

  const handleSendButtons = async (bodyText, buttons, imageFile) => {
    try {
      const { message } = await conversationsApi.sendInteractiveButtons(active._id, bodyText, buttons, imageFile);
      setMessages((prev) => [...prev, message]);
      setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight }), 30);
      toast.success('Interactive buttons sent.');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const handleSendTemplate = async (templateName, languageCode) => {
    try {
      await conversationsApi.sendTemplate(active._id, { templateName, languageCode });
      toast.success('Template sent.');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const handleChatCreated = (conversation) => {
    setConversations((prev) => {
      const exists = prev.some((c) => c._id === conversation._id);
      return exists ? prev.map((c) => (c._id === conversation._id ? conversation : c)) : [conversation, ...prev];
    });
    setShowNewChat(false);
    openConversation(conversation);
  };

  const lastInboundText = [...messages].reverse().find((m) => m.direction === 'inbound' && m.type === 'text')?.text;

  const requestSuggestion = async () => {
    if (!lastInboundText) return;
    try {
      const { suggestion } = await conversationsApi.aiSuggestion(active._id, lastInboundText);
      setAiSuggestion(suggestion);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div className="h-full flex">
      <div className={`${mobileView === 'list' ? 'flex' : 'hidden'} md:flex w-full md:w-auto`}>
        <ChatList
          items={conversations}
          activeId={active?._id}
          onSelect={openConversation}
          filter={filter}
          onFilterChange={setFilter}
          search={search}
          onSearchChange={setSearch}
          loading={listLoading}
          onNewChat={() => setShowNewChat(true)}
        />
      </div>

      <div className={`${mobileView === 'chat' ? 'flex' : 'hidden'} md:flex flex-1 flex-col min-w-0 bg-paper-dim dark:bg-ink-900 w-full`}>
        {!active ? (
          <EmptyState icon={MessagesSquare} title="Select a conversation" description="Choose a conversation from the list to view the chat history." />
        ) : (
          <>
            <div className="h-14 shrink-0 border-b border-ink-100 dark:border-ink-800 bg-white dark:bg-ink-900 flex items-center justify-between px-2 sm:px-4 gap-2">
              <div className="flex items-center gap-1 min-w-0">
                <button
                  onClick={() => setMobileView('list')}
                  className="md:hidden shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-ink-700 hover:bg-ink-50 dark:hover:bg-ink-800/60"
                  aria-label="Back to conversations"
                >
                  <ChevronLeft size={19} />
                </button>
                <button
                  onClick={() => setMobileView('contact')}
                  className="min-w-0 text-left"
                >
                  <div className="text-sm font-medium text-ink-900 dark:text-ink-50 truncate">{active.contact?.displayName || active.contact?.phoneNumber}</div>
                  <div className="text-[11px] text-ink-600 dark:text-ink-100/60 truncate">{active.contact?.phoneNumber}</div>
                </button>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {active.mode === 'HUMAN' && lastInboundText && (
                  <button onClick={requestSuggestion} className="hidden sm:inline-flex text-xs border border-sage-300 text-sage-700 px-2.5 py-1.5 rounded-lg hover:bg-sage-50">
                    Suggest reply
                  </button>
                )}
                <ModeSwitcher mode={active.mode} onChange={handleModeChange} size="sm" />
                <button
                  onClick={() => setMobileView('contact')}
                  className="md:hidden shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-ink-700 hover:bg-ink-50 dark:hover:bg-ink-800/60"
                  aria-label="View contact info"
                >
                  <Info size={18} />
                </button>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto py-4 space-y-3">
              {msgLoading && <div className="text-center text-sm text-ink-600 dark:text-ink-100/60">Loading messages…</div>}
              {!msgLoading && messages.length === 0 && (
                <div className="text-center text-sm text-ink-600 dark:text-ink-100/60">No messages in this conversation yet.</div>
              )}
              {messages.map((m, i) => (
                <div key={m._id}>
                  {(i === 0 || !isSameDay(new Date(messages[i - 1].createdAt), new Date(m.createdAt))) && (
                    <div className="text-center text-[11px] text-ink-600 dark:text-ink-100/60 my-3">{format(new Date(m.createdAt), 'MMMM d, yyyy')}</div>
                  )}
                  <MessageBubble message={m} />
                </div>
              ))}
            </div>

            <MessageComposer
              onSendText={handleSendText}
              onSendMedia={handleSendMedia}
              onSendButtons={handleSendButtons}
              onSendTemplate={handleSendTemplate}
              aiMode={active.mode === 'AI'}
              aiSuggestion={aiSuggestion}
              onAcceptSuggestion={(text) => {
                handleSendText(text);
                setAiSuggestion(null);
              }}
              onDismissSuggestion={() => setAiSuggestion(null)}
              sending={sending}
            />
          </>
        )}
      </div>

      <div className={`${mobileView === 'contact' ? 'flex' : 'hidden'} md:flex flex-col w-full md:w-auto`}>
        <div className="md:hidden h-14 shrink-0 border-b border-ink-100 dark:border-ink-800 bg-white dark:bg-ink-900 flex items-center px-2 gap-1">
          <button
            onClick={() => setMobileView('chat')}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-700 hover:bg-ink-50 dark:hover:bg-ink-800/60"
            aria-label="Back to chat"
          >
            <ChevronLeft size={19} />
          </button>
          <span className="text-sm font-medium text-ink-900 dark:text-ink-50">Contact info</span>
        </div>
        <ContactPanel
          contact={active?.contact}
          onContactUpdated={(updated) => setActive((prev) => ({ ...prev, contact: updated }))}
        />
      </div>

      <NewChatModal open={showNewChat} onClose={() => setShowNewChat(false)} onCreated={handleChatCreated} />
    </div>
  );
}
