'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';

interface TmgtServerUsersFieldsProps {
  users: string[];
  onChange: (nextUsers: string[]) => void;
  suggestedUsers?: string[];
  inputCls: string;
}

export function TmgtServerUsersFields({
  users,
  onChange,
  suggestedUsers = [],
  inputCls,
}: TmgtServerUsersFieldsProps) {
  const [draftUser, setDraftUser] = useState('');

  const addDraftUser = () => {
    const trimmed = draftUser.trim();
    if (!trimmed) return;
    onChange([...users, trimmed]);
    setDraftUser('');
  };

  return (
    <div className="pt-2 border-t border-cyan-500/20 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-mono font-bold text-cyan-200 uppercase flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-amber-300" />
          Danh sách User trên Server ({users.length})
        </span>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          list="tmgt-server-user-suggestions"
          value={draftUser}
          onChange={(e) => setDraftUser(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addDraftUser();
            }
          }}
          placeholder="Nhập tên nhân vật / User rồi bấm + Thêm..."
          className={inputCls}
        />
        <button
          type="button"
          onClick={addDraftUser}
          disabled={!draftUser.trim()}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-bold text-cyan-200 transition cursor-pointer disabled:opacity-40 flex-shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Thêm</span>
        </button>
      </div>

      {suggestedUsers.length > 0 && (
        <datalist id="tmgt-server-user-suggestions">
          {suggestedUsers.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      )}

      {users.length > 0 && (
        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
          {users.map((val, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400 w-14 flex-shrink-0">User {idx + 1}</span>
              <input
                type="text"
                value={val}
                onChange={(e) => {
                  const next = [...users];
                  next[idx] = e.target.value;
                  onChange(next);
                }}
                placeholder={`Tên User ${idx + 1}`}
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => onChange(users.filter((_, i) => i !== idx))}
                title="Xóa User này khỏi server"
                className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 cursor-pointer flex-shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
