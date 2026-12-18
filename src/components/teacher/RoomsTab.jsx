import React, { useState } from 'react';
import { Plus, Lock, Unlock, Trash2, Users, Copy, Check, UserX } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../ToastProvider';

export default function RoomsTab({
  rooms,
  activeRoomCode,
  onSelectRoom,
  onRefresh,
  onClearRoom,
  liveStudentsCount,
}) {
  const showToast = useToast();
  const [newCode, setNewCode] = useState('');
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const handleAddRoom = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({ code: newCode, name: newCode }),
      });
      setNewCode('');
      await onRefresh();
      showToast('สร้างห้องใหม่เรียบร้อยแล้ว');
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleLock = async (room) => {
    await apiRequest(`/api/rooms/${room.id}`, {
      method: 'PUT',
      body: JSON.stringify({ locked: !room.locked }),
    });
    await onRefresh();
    showToast(room.locked ? `ปลดล็อกห้อง ${room.code} แล้ว` : `ล็อกห้อง ${room.code} แล้ว`, 'info');
  };

  const handleDelete = async (room) => {
    if (!confirm(`Delete room ${room.code}?`)) return;
    try {
      await apiRequest(`/api/rooms/${room.id}`, { method: 'DELETE' });
      await onRefresh();
      showToast(`ลบห้อง ${room.code} แล้ว`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const copyJoinUrl = (room) => {
    const url = `${window.location.origin}/student?room=${room.code}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(room.id);
    showToast('คัดลอกลิงก์เข้าห้องแล้ว');
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Add Room */}
      <form
        onSubmit={handleAddRoom}
        className="glass-card rounded-2xl p-5 flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Create New Classroom
          </label>
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toUpperCase())}
            placeholder="e.g. ASTRO501"
            className="w-full px-3.5 py-2.5 rounded-xl cosmic-input text-sm font-mono uppercase"
            required
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 cursor-pointer transition"
        >
          <Plus className="w-4 h-4" /> Add Room
        </button>
        {error && <p className="w-full text-xs text-rose-400">{error}</p>}
      </form>

      {/* Rooms List */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-950/50 border-b border-indigo-500/20 text-xs font-bold uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3.5">Room Name</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Students</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-indigo-500/15 text-sm">
            {rooms.map((r) => {
              const isCurrent = r.code === activeRoomCode;
              const count = isCurrent ? liveStudentsCount : r.studentCount || 0;
              return (
                <tr key={r.id} className={isCurrent ? 'bg-cyan-500/10' : 'hover:bg-indigo-500/10'}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onSelectRoom(r.code)}
                        className="font-mono font-bold text-base text-cyan-300 hover:underline cursor-pointer"
                      >
                        {r.code}
                      </button>
                      {isCurrent && (
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950">
                          Active
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {r.locked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/25 px-2.5 py-1 rounded-full">
                        <Lock className="w-3.5 h-3.5" /> Locked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-1 rounded-full">
                        <Unlock className="w-3.5 h-3.5" /> Open
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1.5 text-slate-200 font-medium">
                      <Users className="w-4 h-4 text-slate-400" /> {count}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => copyJoinUrl(r)}
                        title="Copy Student Join Link"
                        className="px-2.5 py-1.5 rounded-lg border border-indigo-400/30 hover:bg-white/10 text-xs font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === r.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Link
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => toggleLock(r)}
                        title={r.locked ? 'Unlock Room' : 'Lock Room'}
                        className="p-2 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
                      >
                        {r.locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      </button>
                      {isCurrent && count > 0 && (
                        <button
                          onClick={onClearRoom}
                          title="Clear Room (Kick All Students)"
                          className="p-2 rounded-lg hover:bg-amber-500/20 text-amber-400 cursor-pointer"
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                      )}
                      {rooms.length > 1 && (
                        <button
                          onClick={() => handleDelete(r)}
                          title="Delete Room"
                          className="p-2 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
