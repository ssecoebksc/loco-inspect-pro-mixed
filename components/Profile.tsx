
import React, { useState, useEffect } from 'react';
import { User, AppSettings } from '../types';
import { ICONS } from '../constants';
import { storageService } from '../services/storageService';

interface ProfileProps {
  user: User;
  onUpdatePassword: (newPass: string) => void;
}

const Profile: React.FC<ProfileProps> = ({ user, onUpdatePassword }) => {
  const [passwords, setPasswords] = useState({ old: '', new: '', confirm: '' });
  const [settings, setSettings] = useState<AppSettings>({ backendMode: 'supabase', localServerUrl: '' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // Subscribe to settings for initial load and real-time updates while on profile
    const unsub = storageService.subscribeToSettings((cloudSettings) => {
      setSettings(cloudSettings);
    });
    return () => {
      unsub.unsubscribe();
    };
  }, []);

  const handleSaveSettings = async () => {
    if (settings.backendMode === 'local' && !settings.localServerUrl.startsWith('http')) {
      alert("Invalid Local Server URL. It must start with http:// or https://");
      return;
    }
    
    setIsSaving(true);
    try {
      await storageService.updateGlobalSettings(settings);
      alert("Global Configuration Updated. All active devices will sync automatically.");
    } catch (e: any) {
      alert("Failed to update cloud configuration: " + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (passwords.old !== user.password) {
      setError("Current password is incorrect.");
      return;
    }
    if (passwords.new.length < 4) {
      setError("New password must be at least 4 characters.");
      return;
    }
    if (passwords.new !== passwords.confirm) {
      setError("Passwords do not match.");
      return;
    }

    onUpdatePassword(passwords.new);
    setSuccess(true);
    setPasswords({ old: '', new: '', confirm: '' });
  };

  const isAdmin = user.role === 'admin';

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="p-8 bg-indigo-900 text-white flex items-center gap-6">
          <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center text-3xl font-bold backdrop-blur-md">
            {user.username.charAt(0)}
          </div>
          <div>
            <h2 className="text-2xl font-bold">{user.username}</h2>
            <p className="text-indigo-200 font-mono text-sm tracking-widest">{user.hrmsId} &bull; {user.role.toUpperCase()}</p>
          </div>
        </div>

        <div className="p-8 space-y-8">
          {/* Backend Configuration (Admins only) */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 bg-amber-100 text-amber-600 rounded-lg"><ICONS.History /></div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Global Backend Control</h3>
            </div>
            
            <div className={`bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-4 ${!isAdmin ? 'opacity-70 pointer-events-none' : ''}`}>
              {!isAdmin ? (
                <p className="text-[10px] font-bold text-amber-600 bg-amber-50 p-3 rounded-xl border border-amber-100 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"></path></svg>
                  ONLY MASTER ADMIN CAN CHANGE GLOBAL CONFIGURATION.
                </p>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Adjusting these settings affects <strong>ALL devices</strong> globally in real-time.
                </p>
              )}
              
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="mode" 
                    disabled={!isAdmin}
                    checked={settings.backendMode === 'supabase'} 
                    onChange={() => setSettings({...settings, backendMode: 'supabase'})}
                  />
                  <span className="text-sm font-medium">Supabase Cloud</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="mode" 
                    disabled={!isAdmin}
                    checked={settings.backendMode === 'local'} 
                    onChange={() => setSettings({...settings, backendMode: 'local'})}
                  />
                  <span className="text-sm font-medium">Local Server Node</span>
                </label>
              </div>

              {settings.backendMode === 'local' && (
                <div className="space-y-2 animate-in slide-in-from-top-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Master Local Server URL</label>
                  <input 
                    type="url" 
                    disabled={!isAdmin}
                    placeholder="http://192.168.1.5:5000"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-mono"
                    value={settings.localServerUrl}
                    onChange={e => setSettings({...settings, localServerUrl: e.target.value})}
                  />
                </div>
              )}

              {isAdmin && (
                <button 
                  onClick={handleSaveSettings}
                  disabled={isSaving}
                  className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
                >
                  {isSaving ? 'Syncing Global Cloud...' : 'Update All Devices'}
                </button>
              )}
            </div>
          </section>

          {/* Password Change */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg"><ICONS.Check /></div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest">Personal Security</h3>
            </div>
            
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {error && <div className="p-3 bg-rose-50 text-rose-600 text-xs rounded-xl border border-rose-100">{error}</div>}
              {success && <div className="p-3 bg-emerald-50 text-emerald-600 text-xs rounded-xl border border-emerald-100">Password updated successfully!</div>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Current Password</label>
                  <input 
                    type="password"
                    required
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    value={passwords.old}
                    onChange={e => setPasswords({...passwords, old: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">New Password</label>
                  <input 
                    type="password"
                    required
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                    value={passwords.new}
                    onChange={e => setPasswords({...passwords, new: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Confirm New Password</label>
                <input 
                  type="password"
                  required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  value={passwords.confirm}
                  onChange={e => setPasswords({...passwords, confirm: e.target.value})}
                />
              </div>

              <button className="w-full py-4 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition-all">
                Update Security Credentials
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

// Add missing default export
export default Profile;
