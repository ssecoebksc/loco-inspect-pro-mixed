import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import NewInspectionForm from './components/NewInspectionForm';
import InspectionList from './components/InspectionList';
import UserManagement from './components/UserManagement';
import Profile from './components/Profile';
import { User, AppView, Inspection, AppSettings } from './types';
import { storageService } from './services/storageService';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<AppView>(AppView.LOGIN);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [globalSettings, setGlobalSettings] = useState<AppSettings>({ backendMode: 'supabase', localServerUrl: '' });
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [localServerConnected, setLocalServerConnected] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    // 1. Subscribe to Global Settings FIRST
    const unsubSettings = storageService.subscribeToSettings((settings) => {
      setGlobalSettings(settings);
    });

    // 2. Subscribe to Inspections
    const unsubInspections = storageService.subscribeToInspections((data) => {
      setInspections(data);
    });

    // 3. Subscribe to Users
    const unsubUsers = storageService.subscribeToUsers((data) => {
      setUsers(data);
    });

    // Heartbeat check for local server
    const checkServer = async () => {
      const status = await storageService.checkLocalServer();
      setLocalServerConnected(status);
    };
    
    checkServer();
    const serverInterval = setInterval(checkServer, 5000);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      if (unsubSettings) unsubSettings.unsubscribe();
      if (unsubInspections) unsubInspections.unsubscribe();
      if (unsubUsers) unsubUsers.unsubscribe();
      clearInterval(serverInterval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Force re-mapping of inspections whenever settings (like IP) change
  useEffect(() => {
    if (user) {
      storageService.refreshInspections();
    }
  }, [globalSettings.localServerUrl, globalSettings.backendMode]);

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setDeferredPrompt(null);
    }
  };

  const handleLogin = (u: User) => {
    setUser(u);
    setCurrentView(AppView.DASHBOARD);
  };

  const handleLogout = () => {
    setUser(null);
    setCurrentView(AppView.LOGIN);
  };

  const handleSaveInspection = async (newInspection: Inspection) => {
    setIsSyncing(true);
    try {
      await storageService.saveInspection(newInspection);
      setCurrentView(AppView.DASHBOARD);
    } catch (e: any) {
      alert(`Upload Failed: ${e.message}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteInspection = async (id: string) => {
    try {
      await storageService.deleteInspection(id);
    } catch (e: any) {
      alert(`Delete Failed: ${e.message}`);
    }
  };

  const renderContent = () => {
    switch (currentView) {
      case AppView.LOGIN:
        return <Login users={users} onLogin={handleLogin} onRefreshUsers={() => {}} isRefreshing={false} />;
      case AppView.DASHBOARD:
        return user ? (
          <Dashboard 
            user={user} 
            onNavigate={setCurrentView} 
            showInstallBtn={!!deferredPrompt}
            onInstallApp={handleInstallApp}
          />
        ) : null;
      case AppView.NEW_INSPECTION:
        return user ? <NewInspectionForm user={user} onSave={handleSaveInspection} onCancel={() => setCurrentView(AppView.DASHBOARD)} /> : null;
      case AppView.HISTORY:
        return user ? <InspectionList inspections={inspections} users={users} currentUser={user} onDeleteInspection={handleDeleteInspection} /> : null;
      case AppView.USER_MANAGEMENT:
        return user?.role === 'admin' || user?.role === 'supervisor' ? (
          <UserManagement 
            currentUser={user}
            users={users} 
            onAddUser={async (u) => await storageService.saveUser(u)}
            onUpdateUser={async (id, up) => await storageService.updateUser(id, up)}
            onDeleteUser={async (id) => await storageService.deleteUser(id)}
            isSyncing={isSyncing}
          />
        ) : null;
      case AppView.PROFILE:
        return user ? <Profile user={user} onUpdatePassword={(p) => storageService.updateUser(user.id, {password: p})} /> : null;
      default:
        return null;
    }
  };

  const isLocal = globalSettings.backendMode === 'local';
  const localUrlSet = !!globalSettings.localServerUrl;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header 
        user={user} 
        onLogout={handleLogout} 
        onNavigate={setCurrentView}
        onBack={
          currentView !== AppView.LOGIN && currentView !== AppView.DASHBOARD 
            ? () => setCurrentView(AppView.DASHBOARD) 
            : undefined
        }
        title={
          currentView === AppView.NEW_INSPECTION ? "Create New File" : 
          currentView === AppView.HISTORY ? "Previous Files" : 
          currentView === AppView.USER_MANAGEMENT ? "Manage Access" :
          undefined
        }
      />
      
      {user && (
        <div className={`px-4 py-2 text-[10px] font-bold flex items-center justify-between transition-colors ${
          !isOnline ? 'bg-amber-500 text-white' : 
          (isLocal && !localServerConnected) ? 'bg-rose-600 text-white' :
          isSyncing ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-white'
        }`}>
          <div className="flex items-center gap-2 uppercase tracking-widest">
            {!isOnline ? 'Network Offline' : 
             (isLocal && !localServerConnected) ? (localUrlSet ? 'LOCAL BACKEND OFFLINE' : 'LOCAL URL NOT SET') :
             isSyncing ? 'Saving Record...' : `System Ready`}
          </div>
          <div className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${isOnline && (!isLocal || localServerConnected) ? 'bg-emerald-400' : 'bg-red-400'}`} />
            {isLocal ? 'GLOBAL MODE: LOCAL' : 'GLOBAL MODE: CLOUD'}
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto">
        {renderContent()}
      </main>

      {user && (
        <div className="p-3 text-[10px] text-slate-400 bg-white border-t border-slate-100 flex justify-center uppercase tracking-widest font-bold">
          Config Managed by System Admin
        </div>
      )}
    </div>
  );
};

export default App;