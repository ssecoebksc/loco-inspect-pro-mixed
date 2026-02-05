
import React, { useState } from 'react';
import { User } from '../types';
import { ICONS } from '../constants';

interface LoginProps {
  users: User[];
  onLogin: (user: User) => void;
  onRefreshUsers: () => void;
  isRefreshing: boolean;
}

const Login: React.FC<LoginProps> = ({ users, onLogin }) => {
  const [selectedUserId, setSelectedUserId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const user = users.find(u => u.id === selectedUserId);
    if (!user) {
      setError("Please select a user.");
      return;
    }

    if (user.password && password !== user.password) {
      setError("Incorrect password. Please try again.");
      return;
    }

    onLogin(user);
  };

  // Sort users so Admin1 is always at the top
  const sortedUsers = [...users].sort((a, b) => {
    if (a.username === 'Admin1') return -1;
    if (b.username === 'Admin1') return 1;
    return a.username.localeCompare(b.username);
  });

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center p-6 bg-slate-50">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100">
        <div className="bg-indigo-900 p-8 text-white flex flex-col items-center gap-4 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
          <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-indigo-500/20 rounded-full blur-xl" />
          
          <div className="bg-white/20 p-4 rounded-3xl text-white backdrop-blur-md shadow-inner border border-white/20">
            <ICONS.Train />
          </div>
          <div className="text-center z-10">
            <h2 className="text-2xl font-black tracking-tight">LOCOINSPECT PRO</h2>
            <p className="text-indigo-200 text-xs font-bold uppercase tracking-[0.2em] mt-1">Railway Cloud Portal</p>
          </div>
        </div>

        <form onSubmit={handleLogin} className="p-8 space-y-6">
          {error && (
            <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 text-xs font-bold rounded-2xl text-center animate-in shake duration-300">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Select Operator</label>
            <div className="relative">
              <select 
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full pl-4 pr-10 py-4 bg-slate-50 border border-slate-200 rounded-2xl appearance-none focus:ring-2 focus:ring-indigo-500 transition-all font-bold text-slate-700"
                required
              >
                <option value="">{users.length === 0 ? 'Connecting to Cloud...' : 'Choose User Account'}</option>
                {sortedUsers.map(user => (
                  <option key={user.id} value={user.id} className={user.username === 'Admin1' ? 'font-bold text-indigo-600' : ''}>
                    {user.username} {user.role === 'admin' ? '[MASTER ADMIN]' : `(${user.hrmsId})`}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block ml-1">Access Password</label>
            <input 
              type="password" 
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all font-bold tracking-widest text-slate-700"
              required
            />
          </div>

          <button 
            type="submit"
            disabled={users.length === 0}
            className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm shadow-xl shadow-indigo-200 transition-all transform active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-3"
          >
            SIGN IN TO PORTAL
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path></svg>
          </button>
          
          <div className="pt-2">
            <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl">
              <p className="text-[9px] text-amber-700 font-bold leading-tight uppercase tracking-tight">
                <span className="text-amber-800">System Access:</span> Default credentials for Master Admin are <span className="underline">Admin1</span> / <span className="underline">password</span>.
              </p>
            </div>
          </div>
          
          <p className="text-center text-[9px] font-bold text-slate-400 uppercase tracking-widest">
            Railway Maintenance Division &bull; Secure Data Node
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
