import React, { useState } from 'react';
import { User, AuditLogEntry, UserRole } from '../types';
import { Users, ShieldCheck, Lock, Unlock, Key, Activity } from 'lucide-react';

interface UserManagementViewProps {
  users: User[];
  auditLogs: AuditLogEntry[];
  onToggleUserActive: (id: number) => void;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  users,
  auditLogs,
  onToggleUserActive,
}) => {
  const [tab, setTab] = useState<'USERS' | 'LOGS'>('USERS');

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-[#162335] p-4 rounded-xl border border-[#1E3A5F] flex justify-between items-center">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <Users className="w-5 h-5 text-[#17A2B8]" />
            <span>User Management & Security Access Controls</span>
          </h1>
          <p className="text-xs text-[#9AA0A6]">
            BCrypt hashed credentials, account locking policy, and audit trail logs
          </p>
        </div>

        <div className="flex space-x-2 bg-[#1A2940] p-1 rounded-lg border border-[#1E3A5F]">
          <button
            onClick={() => setTab('USERS')}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${
              tab === 'USERS' ? 'bg-[#17A2B8] text-white' : 'text-[#9AA0A6] hover:text-white'
            }`}
          >
            User Accounts ({users.length})
          </button>
          <button
            onClick={() => setTab('LOGS')}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${
              tab === 'LOGS' ? 'bg-[#17A2B8] text-white' : 'text-[#9AA0A6] hover:text-white'
            }`}
          >
            Audit Logs ({auditLogs.length})
          </button>
        </div>
      </div>

      {tab === 'USERS' ? (
        <div className="bg-[#162335] border border-[#1E3A5F] rounded-xl overflow-hidden shadow">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="bg-[#0F1B2D] text-[#9AA0A6] uppercase text-[10px] font-bold tracking-wider border-b border-[#1E3A5F]">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E3A5F]/60 font-mono">
                {users.map((u, idx) => (
                  <tr key={u.id} className="hover:bg-[#1C2D45] transition">
                    <td className="py-3 px-4 text-[#5F6B7A]">{idx + 1}</td>
                    <td className="py-3 px-4 font-sans font-semibold text-white">{u.fullName}</td>
                    <td className="py-3 px-4 text-cyan-400">{u.username}</td>
                    <td className="py-3 px-4 font-sans">
                      <span className="px-2 py-0.5 rounded bg-[#1A2940] border border-[#1E3A5F] text-[#17A2B8] font-bold text-[11px]">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-200">{u.createdDate}</td>
                    <td className="py-3 px-4 text-center font-sans">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.isActive
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-sans">
                      <button
                        onClick={() => onToggleUserActive(u.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium transition flex items-center justify-center space-x-1 mx-auto ${
                          u.isActive
                            ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white'
                            : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-white'
                        }`}
                      >
                        {u.isActive ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        <span>{u.isActive ? 'Deactivate' : 'Activate'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-[#162335] border border-[#1E3A5F] rounded-xl overflow-hidden shadow">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="bg-[#0F1B2D] text-[#9AA0A6] uppercase text-[10px] font-bold tracking-wider border-b border-[#1E3A5F]">
                <tr>
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity Type</th>
                  <th className="py-3 px-4">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E3A5F]/60 font-mono">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#1C2D45] transition">
                    <td className="py-3 px-4 text-[#5F6B7A]">{log.id}</td>
                    <td className="py-3 px-4 text-gray-200">{log.timestamp}</td>
                    <td className="py-3 px-4 font-sans font-semibold text-white">{log.userName}</td>
                    <td className="py-3 px-4 font-sans font-bold text-[#17A2B8]">{log.action}</td>
                    <td className="py-3 px-4 text-gray-300">{log.entityType}</td>
                    <td className="py-3 px-4 font-sans text-[#9AA0A6]">{log.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
