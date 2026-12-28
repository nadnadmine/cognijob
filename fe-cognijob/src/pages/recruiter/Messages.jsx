import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, Send, Loader2, ChevronLeft, ShieldCheck, Unlock } from 'lucide-react';
import {
  fetchConversations,
  fetchConversationMessages,
  sendMessage,
  markConversationRead,
} from '../../services/conversationServices';
import { getUser } from '../../utils/storage';

export default function Messages() {
  const location = useLocation();
  const currentUser = getUser();

  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChat, setSelectedChat] = useState(null);
  const [inputText, setInputText] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const loadConversations = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoadingList(true);
      const res = await fetchConversations();
      if (res.data?.success) {
        const list = res.data.data?.conversations || [];
        const formatted = list.map((c) => {
          const displayName = c.seekerName || c.candidateAlias || 'Kandidat Anonim';
          return {
            conversationId: c.conversationId,
            applicationId: c.applicationId,
            name: displayName,
            jobTitle: c.jobTitle || 'Lowongan',
            isAnonymous: c.isAnonymous,
            isIdentityRevealed: c.isIdentityRevealed,
            lastMessagePreview: c.lastMessagePreview,
            lastMessageAt: c.lastMessageAt,
            unreadCount: c.unreadCount || 0,
            recruiterId: c.recruiterId,
          };
        });
        setChats(formatted);

        const targetId = location.state?.conversationId;
        if (targetId && !silent) {
          const match = formatted.find((c) => c.conversationId === targetId);
          if (match) setSelectedChat(match);
        }
      }
    } catch {
      // keep state
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, [location.state?.conversationId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadMessages = useCallback(async (convId, silent = false) => {
    try {
      if (!silent) setLoadingMessages(true);
      const res = await fetchConversationMessages(convId);
      if (res.data?.success) {
        setMessages(res.data.data?.messages || []);
      }
      if (!silent) {
        await markConversationRead(convId).catch(() => {});
        setChats((prev) =>
          prev.map((c) => (c.conversationId === convId ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch {
      // ignore
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedChat) return;
    loadMessages(selectedChat.conversationId);
    const interval = setInterval(() => {
      loadMessages(selectedChat.conversationId, true);
      loadConversations(true);
    }, 8000);
    return () => clearInterval(interval);
  }, [selectedChat, loadMessages, loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedChat || sending) return;

    const bodyText = inputText.trim();
    setInputText('');
    setSending(true);
    try {
      const res = await sendMessage(selectedChat.conversationId, bodyText);
      if (res.data?.success) {
        const newMsg = res.data.data;
        setMessages((prev) => [...prev, newMsg]);
        setChats((prev) =>
          prev.map((c) =>
            c.conversationId === selectedChat.conversationId
              ? { ...c, lastMessagePreview: newMsg.body, lastMessageAt: newMsg.createdAt }
              : c
          )
        );
      }
    } catch {
      setInputText(bodyText);
    } finally {
      setSending(false);
    }
  };

  const filteredChats = chats.filter(
    (c) =>
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.jobTitle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex h-[calc(100vh-80px)] overflow-hidden bg-white font-poppins animate-fade-in">
      {/* SIDEBAR CHAT */}
      <div
        className={`w-full md:w-[350px] border-r border-black/15 flex-col bg-white ${
          selectedChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-6">
          <h1 className="text-2xl font-bold text-[#0B173D] mb-4">Pesan</h1>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Cari kandidat atau posisi..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#FBFAFF] border border-[#1E42AC]/40 rounded-xl outline-none focus:border-[#1E42AC] text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {loadingList ? (
            <div className="flex justify-center p-6">
              <Loader2 className="animate-spin text-[#1E42AC]" />
            </div>
          ) : filteredChats.length > 0 ? (
            filteredChats.map((chat) => {
              const isActive = selectedChat?.conversationId === chat.conversationId;
              return (
                <div
                  key={chat.conversationId}
                  onClick={() => setSelectedChat(chat)}
                  className={`p-4 mx-3 mb-1.5 rounded-2xl flex items-center gap-3 cursor-pointer transition-all ${
                    isActive
                      ? 'bg-[#E9EBF8] border-l-4 border-l-[#6B5BAE]'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="w-11 h-11 rounded-full bg-[#CFD6F0] flex items-center justify-center font-bold text-[#0B173D] shrink-0 text-sm">
                    {chat.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-[#0B173D] text-[14px] truncate">{chat.name}</h4>
                    <p className="text-[11px] text-[#6B5BAE] font-medium truncate">{chat.jobTitle}</p>
                    <p className="text-xs text-gray-500 truncate">
                      {chat.lastMessagePreview || 'Belum ada pesan'}
                    </p>
                  </div>
                  {chat.unreadCount > 0 && !isActive && (
                    <span className="w-5 h-5 bg-[#1E42AC] text-white rounded-full flex items-center justify-center text-[10px] font-bold shrink-0">
                      {chat.unreadCount}
                    </span>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center p-6 text-sm text-gray-400">
              Belum ada percakapan. Buka detail pelamar lalu klik &quot;Kirim Pesan&quot; untuk memulai obrolan.
            </div>
          )}
        </div>
      </div>

      {/* CHAT KANAN */}
      <div className={`flex-1 flex-col bg-[#F1F4FF] ${selectedChat ? 'flex' : 'hidden md:flex'}`}>
        {selectedChat ? (
          <>
            <div className="h-[75px] px-4 md:px-6 flex items-center justify-between bg-white border-b border-black/10">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedChat(null)}
                  className="md:hidden p-1.5 rounded-lg text-[#0B173D] hover:bg-gray-100 cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="min-w-0">
                  <h4 className="font-bold text-[#0B173D] text-[15px] truncate">{selectedChat.name}</h4>
                  <p className="text-[11px] text-gray-500 truncate">{selectedChat.jobTitle}</p>
                </div>
              </div>

              {selectedChat.isAnonymous && !selectedChat.isIdentityRevealed ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#1E42AC] text-[11px] font-semibold shrink-0">
                  <ShieldCheck size={13} /> Anonim
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#D1FADF] text-[#027A48] text-[11px] font-semibold shrink-0">
                  <Unlock size={13} /> Terbuka
                </span>
              )}
            </div>

            <div className="flex-1 p-4 md:p-6 overflow-y-auto flex flex-col gap-4 scrollbar-hide">
              {loadingMessages ? (
                <div className="flex-1 flex items-center justify-center">
                  <Loader2 className="animate-spin text-[#1E42AC]" size={30} />
                </div>
              ) : messages.length > 0 ? (
                messages.map((msg) => {
                  const isMe = msg.isFromMe ?? msg.senderId === currentUser?.userId;
                  return (
                    <div
                      key={msg.messageId}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] md:max-w-[70%] p-4 rounded-2xl text-[13px] shadow-sm leading-relaxed ${
                          isMe
                            ? 'bg-[#1E42AC] text-white rounded-tr-none'
                            : 'bg-white text-[#0B173D] border border-[#1E42AC]/25 rounded-tl-none'
                        }`}
                      >
                        {msg.body}
                      </div>
                      <span className="text-[10px] text-gray-400 mt-1">{formatTime(msg.createdAt)}</span>
                    </div>
                  );
                })
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
                  Mulai percakapan dengan mengirim pesan pertama kepada kandidat.
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-black/10">
              <div className="flex gap-2 bg-[#F1F4FF] p-2 rounded-2xl border border-[#1E42AC]">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Tulis pesan untuk kandidat..."
                  className="flex-1 bg-transparent px-4 outline-none text-sm text-[#0B173D]"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || sending}
                  className="bg-[#1E42AC] p-2.5 rounded-xl text-white hover:bg-[#153285] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Send size={18} />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400 bg-white">
            <div className="w-28 h-28 bg-[#F3F1FB] rounded-full flex items-center justify-center mb-5">
              <Send size={42} className="-rotate-12 text-[#1E42AC] opacity-40" />
            </div>
            <p className="font-bold text-[#0B173D] text-[16px]">Belum ada pesan dibuka</p>
            <p className="text-xs text-gray-500 mt-1 max-w-xs">
              Pilih percakapan kandidat di sebelah kiri untuk melanjutkan diskusi seleksi.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
