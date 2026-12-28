import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, Send, Loader2, ChevronLeft } from 'lucide-react';
import {
  fetchConversations,
  fetchConversationMessages,
  sendMessage,
  markConversationRead,
} from '../../services/conversationServices';
import { getUser } from '../../utils/storage';

const avatarColors = [
  'bg-[#E9EBF8]',
  'bg-blue-100',
  'bg-green-100',
  'bg-yellow-100',
  'bg-purple-100',
  'bg-pink-100',
];

export default function MessagesJob() {
  const location = useLocation();
  const currentUser = getUser();

  const [conversations, setConversations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChat, setSelectedChat] = useState(null);

  const [messages, setMessages] = useState([]);
  const [currentConvDetail, setCurrentConvDetail] = useState(null);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const messagesEndRef = useRef(null);

  const loadConversations = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoadingList(true);
      const res = await fetchConversations();
      if (res.data?.success) {
        const list = res.data.data?.conversations || [];
        const formatted = list.map((c, index) => {
          const words = (c.companyName || 'Perusahaan').split(' ');
          const initials = words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
          return {
            id: c.conversationId,
            name: c.companyName || 'Perusahaan',
            jobTitle: c.jobTitle || 'Lowongan',
            avatar: initials,
            color: avatarColors[index % avatarColors.length],
            lastMessagePreview: c.lastMessagePreview,
            lastMessageAt: c.lastMessageAt,
            unreadCount: c.unreadCount || 0,
          };
        });
        setConversations(formatted);

        const targetId = location.state?.conversationId;
        if (targetId && !silent) {
          const match = formatted.find((c) => c.id === targetId);
          if (match) setSelectedChat(match);
        }
      }
    } catch {
      // keep existing state
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, [location.state?.conversationId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const loadMessagesAndMarkRead = useCallback(async (convId, silent = false) => {
    try {
      if (!silent) setLoadingMessages(true);
      const res = await fetchConversationMessages(convId);
      if (res.data?.success) {
        setMessages(res.data.data?.messages || []);
        setCurrentConvDetail(res.data.data?.conversation || null);
      }

      if (!silent) {
        await markConversationRead(convId).catch(() => {});
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
        );
      }
    } catch {
      // ignore polling error
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedChat) return;
    loadMessagesAndMarkRead(selectedChat.id);
    const interval = setInterval(() => {
      loadMessagesAndMarkRead(selectedChat.id, true);
      loadConversations(true);
    }, 8000);
    return () => clearInterval(interval);
  }, [selectedChat, loadMessagesAndMarkRead, loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const filteredConversations = conversations.filter(
    (chat) =>
      chat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chat.jobTitle.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedChat || sending) return;

    const textPayload = inputText.trim();
    setInputText('');
    setSending(true);

    try {
      const res = await sendMessage(selectedChat.id, textPayload);
      if (res.data?.success) {
        const newMsg = res.data.data;
        setMessages((prev) => [...prev, newMsg]);
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedChat.id
              ? { ...c, lastMessagePreview: newMsg.body, lastMessageAt: newMsg.createdAt }
              : c
          )
        );
      }
    } catch {
      setInputText(textPayload);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Baru';
    const d = new Date(dateStr);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) {
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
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
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Cari perusahaan atau posisi..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 bg-[#FFFFFF] border border-[#1E42AC] rounded-xl outline-none focus:border-[#1E42AC]/50 text-sm transition-all"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {loadingList ? (
            <div className="flex justify-center p-6">
              <Loader2 className="animate-spin text-[#1E42AC]" />
            </div>
          ) : filteredConversations.length > 0 ? (
            filteredConversations.map((chat) => {
              const isActive = selectedChat?.id === chat.id;
              return (
                <div
                  key={chat.id}
                  onClick={() => setSelectedChat(chat)}
                  className={`p-4 mx-4 mb-2 flex items-center gap-3 cursor-pointer rounded-2xl transition-all ${
                    isActive ? 'bg-[#F1F4FF] border border-[#6B5BAE]/20' : 'hover:bg-gray-50'
                  }`}
                >
                  <div
                    className={`w-12 h-12 rounded-full ${chat.color} flex items-center justify-center font-bold text-[#0B173D] shrink-0 shadow-sm text-sm`}
                  >
                    {chat.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <h4 className="font-bold text-[#0B173D] text-[14px] truncate">{chat.name}</h4>
                      <span className="text-[10px] text-gray-400 shrink-0 ml-2">
                        {formatDate(chat.lastMessageAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B5BAE] font-medium truncate">{chat.jobTitle}</p>
                    <p
                      className={`text-[12px] truncate ${
                        isActive ? 'text-[#1E42AC] font-medium' : 'text-gray-500'
                      }`}
                    >
                      {chat.lastMessagePreview || 'Belum ada pesan'}
                    </p>
                  </div>
                  {chat.unreadCount > 0 && !isActive && (
                    <div className="w-5 h-5 bg-[#1E42AC] rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                      {chat.unreadCount}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center p-6 text-sm text-gray-400">
              Belum ada percakapan. Percakapan akan muncul saat recruiter menghubungimu.
            </div>
          )}
        </div>
      </div>

      {/* CHAT AREA KANAN */}
      <div
        className={`flex-1 flex-col bg-[#F1F4FF] ${
          selectedChat ? 'flex' : 'hidden md:flex'
        }`}
      >
        {selectedChat ? (
          <>
            <div className="h-[75px] px-4 md:px-8 flex justify-between items-center bg-white border-b border-black/5 shadow-sm z-10">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedChat(null)}
                  className="md:hidden p-1.5 rounded-lg text-[#0B173D] hover:bg-gray-100 cursor-pointer"
                  aria-label="Kembali ke daftar pesan"
                >
                  <ChevronLeft size={20} />
                </button>
                <div
                  className={`w-10 h-10 rounded-full ${selectedChat.color} flex items-center justify-center font-bold text-[#1E42AC] text-xs shadow-inner shrink-0`}
                >
                  {selectedChat.avatar}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-[#0B173D] text-[15px] md:text-[16px] truncate">
                    {selectedChat.name}
                  </h4>
                  <p className="text-[11px] text-gray-500 font-medium truncate">
                    Melamar: {selectedChat.jobTitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 p-4 md:p-8 overflow-y-auto flex flex-col gap-5 scrollbar-hide">
              {loadingMessages ? (
                <div className="flex-1 flex justify-center items-center">
                  <Loader2 className="w-8 h-8 animate-spin text-[#1E42AC]" />
                </div>
              ) : messages.length > 0 ? (
                messages.map((msg) => {
                  const isMe =
                    msg.isFromMe ??
                    (msg.senderId === currentUser?.userId ||
                      msg.senderId === currentConvDetail?.jobSeekerId);

                  return (
                    <div key={msg.messageId} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[80%] md:max-w-[70%] p-4 text-[13px] leading-relaxed shadow-sm ${
                          isMe
                            ? 'bg-[#1E42AC] text-white rounded-2xl rounded-tr-none'
                            : 'bg-white text-[#0B173D] border border-[#1E42AC]/30 rounded-2xl rounded-tl-none'
                        }`}
                      >
                        {msg.body}
                      </div>
                      <span className="text-[10px] text-gray-400 mt-1.5 font-medium">
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="flex-1 flex items-center justify-center text-sm text-gray-400 font-medium">
                  Belum ada pesan di percakapan ini.
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 md:p-6 bg-white border-t border-black/10">
              <form
                onSubmit={handleSendMessage}
                className="flex gap-3 bg-[#F1F4FF] p-2 rounded-2xl border border-[#1E42AC]"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Tulis pesan untuk recruiter..."
                  className="flex-1 bg-transparent px-4 outline-none text-[13px] text-[#0B173D]"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || sending}
                  className="bg-[#1E42AC] disabled:opacity-50 disabled:cursor-not-allowed p-2.5 rounded-xl text-white hover:bg-[#153285] shadow-md transition-all cursor-pointer"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-gray-400 bg-white">
            <div className="w-32 h-32 bg-[#F3F1FB] rounded-full flex items-center justify-center mb-6 shadow-inner">
              <Send size={48} className="-rotate-12 text-[#1E42AC] opacity-40" />
            </div>
            <h3 className="font-bold text-[#0B173D] text-[18px] mb-2">Belum ada pesan dibuka</h3>
            <p className="text-[13px] text-gray-500 max-w-xs leading-relaxed">
              Pilih salah satu recruiter atau perusahaan di sebelah kiri untuk mulai berkonsultasi mengenai lamaranmu.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
