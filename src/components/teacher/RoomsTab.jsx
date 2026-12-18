import React, { useState } from 'react';
import { Plus, Lock, Unlock, Trash2, Users, Copy, Check, UserX } from 'lucide-react';
import { apiRequest } from '../../lib/api';

export default function RoomsTab({
  rooms,
  activeRoomCode,
  onSelectRoom,
  onRefresh,
  onClearRoom,
  liveStudentsCount,
}) {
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
  };

  const handleDelete = async (room) => {
    if (!confirm(`Delete room ${room.code}?`)) return;
    try {
      await apiRequest(`/api/rooms/${room.id}`, { method: 'DELETE' });
      await onRefresh();
    } catch (err) {
      alert(err.message);
    }
  };

  const copyJoinUrl = (room) => {
    const url = `${window.location.origin}/student?room=${room.code}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(room.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Add Room */}
      <form
        onSubmit={handleAddRoom}
        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
            Create New Room
          </label>
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toUpperCase())}
            placeholder="e.g. MATH202"
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#007A87]"
            required
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#F26522] hover:bg-[#D95416] text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Room
        </button>
        {error && <p className="w-full text-xs text-red-600">{error}</p>}
      </form>

      {/* Rooms List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3.5">Room Name</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5">Students</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {rooms.map((r) => {
              const isCurrent = r.code === activeRoomCode;
              const count = isCurrent ? liveStudentsCount : r.studentCount || 0;
              return (
                <tr key={r.id} className={isCurrent ? 'bg-[#E6F4F5]/40' : 'hover:bg-slate-50'}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onSelectRoom(r.code)}
                        className="font-mono font-bold text-base text-[#007A87] hover:underline cursor-pointer"
                      >
                        {r.code}
                      </button>
                      {isCurrent && (
                        <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#007A87] text-white">
                          Active
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {r.locked ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                        <Lock className="w-3.5 h-3.5" /> Locked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                        <Unlock className="w-3.5 h-3.5" /> Open
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1.5 text-slate-600 font-medium">
                      <Users className="w-4 h-4 text-slate-400" /> {count}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => copyJoinUrl(r)}
                        title="Copy Student Join Link"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-600 inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === r.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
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
                        className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                      >
                        {r.locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      </button>
                      {isCurrent && count > 0 && (
                        <button
                          onClick={onClearRoom}
                          title="Clear Room (Kick All Students)"
                          className="p-2 rounded-lg hover:bg-amber-50 text-amber-600 cursor-pointer"
                        >
                          <UserX className="w-4 h-4" />
                        </button>
                      )}
                      {rooms.length > 1 && (
                        <button
                          onClick={() => handleDelete(r)}
                          title="Delete Room"
                          className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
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
