import React from 'react';
import { ICONS } from '../constants';
import { User, AppView } from '../types';

interface DashboardProps {
  user: User;
  onNavigate: (view: AppView) => void;
  showInstallBtn?: boolean;
  onInstallApp?: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onNavigate, showInstallBtn, onInstallApp }) => {
  const isAdmin = user.role === 'admin';
  const isAdminOrSupervisor = user.role === 'admin' || user.role === 'supervisor';

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-3xl font-extrabold text-slate-800">Hello, {user.username}</h2>
            {isAdmin && (
              <span className="bg-indigo-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest shadow-lg shadow-indigo-100">
                System Admin
              </span>
            )}
          </div>
          <p className="text-slate-500 font-medium">Railway Asset Maintenance Control</p>
        </div>
        
        <div className="flex items-center gap-2">
          {showInstallBtn && (
            <button 
              onClick={onInstallApp}
              className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-xl font-bold text-xs items-center gap-2 hover:bg-indigo-200 transition-all border border-indigo-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
              Install App
            </button>
          )}
          {isAdmin && (
            <button 
              onClick={() => onNavigate(AppView.PROFILE)}
              className="px-4 py-2 bg-slate-800 text-white rounded-xl font-bold text-xs items-center gap-2 hover:bg-slate-700 transition-all shadow-lg shadow-slate-200"
            >
              Infrastructure Settings
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <button 
          onClick={() => onNavigate(AppView.NEW_INSPECTION)}
          className="group relative bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col items-center text-center gap-4 hover:shadow-2xl hover:shadow-indigo-50 hover:-translate-y-2 transition-all duration-300"
        >
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 group-hover:rotate-12">
            <ICONS.Plus />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-800 tracking-tight">New Entry</h3>
            <p className="text-slate-500 text-xs mt-1 font-medium leading-relaxed">
              Create a new digital inspection file.
            </p>
          </div>
        </button>

        <button 
          onClick={() => onNavigate(AppView.HISTORY)}
          className="group relative bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col items-center text-center gap-4 hover:shadow-2xl hover:shadow-amber-50 hover:-translate-y-2 transition-all duration-300"
        >
          <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-all duration-500 group-hover:-rotate-12">
            <ICONS.History />
          </div>
          <div>
            <h3 className="text-xl font-black text-slate-800 tracking-tight">Records</h3>
            <p className="text-slate-500 text-xs mt-1 font-medium leading-relaxed">
              Browse and search archived reports.
            </p>
          </div>
        </button>

        {isAdminOrSupervisor && (
          <button 
            onClick={() => onNavigate(AppView.USER_MANAGEMENT)}
            className="group relative bg-white p-8 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col items-center text-center gap-4 hover:shadow-2xl hover:shadow-emerald-50 hover:-translate-y-2 transition-all duration-300"
          >
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all duration-500 group-hover:scale-110">
              <ICONS.User />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-800 tracking-tight">Staff Control</h3>
              <p className="text-slate-500 text-xs mt-1 font-medium leading-relaxed">
                Manage accounts and access levels.
              </p>
            </div>
          </button>
        )}
      </div>

      <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-[2.5rem] p-10 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl shadow-indigo-200 border border-white/5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20" />
        
        <div className="space-y-6 flex-1 z-10">
          <div>
            <h4 className="text-indigo-400 uppercase tracking-[0.3em] text-[10px] font-black">System Status Node</h4>
            <p className="text-2xl font-black mt-1">Infrastructure Control Active</p>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm font-bold bg-white/5 px-5 py-4 rounded-2xl border border-white/5 backdrop-blur-md">
              <div className="p-1.5 bg-emerald-500 rounded-lg text-white shadow-lg shadow-emerald-500/30">
                <ICONS.Check />
              </div>
              <span>Database Status: <strong className="text-emerald-400 ml-1">Real-time Connected</strong></span>
            </div>
            <p className="text-xs text-slate-400 font-medium leading-relaxed max-w-sm">
              All digital reports are stored securely in your primary repository.
            </p>
          </div>
        </div>
        
        <div className="flex flex-col gap-4 w-full md:w-auto z-10">
          <button 
            onClick={() => onNavigate(AppView.HISTORY)}
            className="bg-indigo-600 text-white px-10 py-5 rounded-2xl font-black text-sm hover:bg-indigo-500 transition-all shadow-2xl shadow-indigo-900/50 active:scale-95 flex items-center justify-center gap-3"
          >
            OPEN REPOSITORY
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;