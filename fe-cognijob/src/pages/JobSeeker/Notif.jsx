import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, CheckCheck, Trash2, BellOff } from 'lucide-react';
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
} from '../../services/notificationServices';

const TYPE_BADGE = {
  application_status: { label: 'Status Update', color: 'bg-[#D7CDEF] text-[#6B5BAE]' },
  new_message: { label: 'Pesan Baru', color: 'bg-[#D0E4FF] text-[#1E42AC]' },
  job_recommendation: { label: 'Rekomendasi', color: 'bg-[#D1FAE5] text-[#328C4A]' },
  deadline_reminder: { label: 'Deadline', color: 'bg-[#FEE2E2] text-[#EF4444]' },
  new_applicant: { label: 'Pelamar Baru', color: 'bg-[#FEF3C7] text-[#92400E]' },
};

const getDayCategory = (dateStr) => {
  const d = new Date(dateStr);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfToday.getDate() - 1);

  if (d >= startOfToday) return 'Hari Ini';
  if (d >= startOfYesterday) return 'Kemarin';
  return 'Sebelumnya';
};

const formatRelativeTime = (dateStr) => {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffMins = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMins < 1) return 'Baru saja';
  if (diffMins < 60) return `${diffMins} Menit Lalu`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} Jam Lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} Hari Lalu`;
  return new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function Notif() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchNotifications({ limit: 50 });
      if (res.data?.success) {
        setNotifications(res.data.data?.notifications || []);
        setUnreadCount(res.data.data?.unreadCount || 0);
      }
    } catch {
      setError('Gagal memuat notifikasi. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (item) => {
    if (!item.isRead) {
      try {
        await markNotificationRead(item.notificationId);
        setNotifications((prev) =>
          prev.map((n) =>
            n.notificationId === item.notificationId ? { ...n, isRead: true } : n
          )
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }

    if (item.type === 'new_message') {
      navigate('/jobseeker/messages', {
        state: item.referenceId ? { conversationId: item.referenceId } : undefined,
      });
    } else if (item.type === 'application_status') {
      navigate('/jobseeker/applicant-status');
    } else if (item.type === 'deadline_reminder' && item.referenceId) {
      navigate(`/jobseeker/joblisting/${item.referenceId}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteNotification(id);
      const removed = notifications.find((n) => n.notificationId === id);
      setNotifications((prev) => prev.filter((n) => n.notificationId !== id));
      if (removed && !removed.isRead) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      // ignore
    }
  };

  const grouped = ['Hari Ini', 'Kemarin', 'Sebelumnya']
    .map((cat) => ({
      category: cat,
      items: notifications.filter((n) => getDayCategory(n.createdAt) === cat),
    }))
    .filter((g) => g.items.length > 0);

  if (loading) {
    return (
      <div className="w-full min-h-[70vh] flex flex-col items-center justify-center bg-[#FBFAFF]">
        <Loader2 size={36} className="animate-spin text-[#1E42AC]" />
        <p className="mt-3 text-[#1E42AC] font-semibold text-sm">Memuat notifikasi...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 md:px-8 py-8 md:py-10 animate-fade-in font-poppins">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B173D] mb-2">Notifications</h1>
          <p className="text-gray-500 text-[14px] md:text-[15px] max-w-2xl">
            Lihat semua pemberitahuan penting tentang status lamaran, pesan baru, dan aktivitas akunmu di sini.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#1E42AC] text-[#1E42AC] text-[13px] font-semibold hover:bg-[#1E42AC] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <CheckCheck size={16} /> Tandai Semua Dibaca ({unreadCount})
          </button>
        )}
      </div>

      {error && (
        <div className="max-w-[800px] mx-auto bg-[#FEE2E2] text-[#B91C1C] px-4 py-3 rounded-xl text-sm font-medium mb-6">
          {error}
        </div>
      )}

      <div className="max-w-[800px] mx-auto flex flex-col gap-10">
        {grouped.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-[#CDD6EE] rounded-[24px] p-12 text-center flex flex-col items-center">
            <BellOff size={40} className="text-[#1E42AC]/40 mb-3" />
            <h3 className="font-bold text-[#0B173D] text-[16px] mb-1">Belum Ada Notifikasi</h3>
            <p className="text-gray-400 text-[13px]">
              Pembaruan status lamaran dan pesan dari recruiter akan muncul di sini secara otomatis.
            </p>
          </div>
        ) : (
          grouped.map(({ category, items }) => (
            <div key={category} className="flex flex-col gap-4">
              <h2 className="text-[#1E42AC] font-bold text-[18px] ml-2">{category}</h2>

              <div className="flex flex-col gap-4">
                {items.map((item) => {
                  const badge = TYPE_BADGE[item.type] || {
                    label: 'Info',
                    color: 'bg-[#EAECF9] text-[#1E42AC]',
                  };
                  return (
                    <div
                      key={item.notificationId}
                      onClick={() => handleMarkRead(item)}
                      className={`bg-white border-2 rounded-[24px] p-6 md:p-7 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer relative ${
                        item.isRead ? 'border-[#CDD6EE]/70 opacity-85' : 'border-[#1E42AC]'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-3 mb-2">
                        <div className="flex items-center gap-2.5">
                          {!item.isRead && (
                            <span className="w-2.5 h-2.5 rounded-full bg-[#1E42AC] shrink-0" />
                          )}
                          <h3 className="font-bold text-[16px] md:text-[17px] text-[#0B173D]">
                            {item.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, item.notificationId)}
                          className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                          aria-label="Hapus notifikasi"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      <p className="text-gray-500 text-[13px] md:text-[14px] leading-relaxed mb-5">
                        {item.body}
                      </p>

                      <div className="flex items-center gap-3 flex-wrap">
                        <span
                          className={`${badge.color} px-4 py-1 rounded-full text-[11px] font-bold border border-black/5`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-gray-400 text-[12px] font-medium">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                        {!item.isRead && (
                          <span className="text-[11px] font-semibold text-[#1E42AC]">• Belum dibaca</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
