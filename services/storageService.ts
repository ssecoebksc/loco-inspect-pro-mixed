import { supabase } from './supabase';
import { Inspection, User, AppSettings, SyncStatus } from '../types';

/**
 * SQL SCHEMA FOR SUPABASE (Run this in Supabase SQL Editor):
 * 
 * create table public.app_config (
 *   id text primary key,
 *   backend_mode text not null default 'supabase',
 *   local_url text,
 *   updated_at timestamp with time zone default now()
 * );
 * 
 * alter table public.app_config enable row level security;
 * create policy "Public read access" on public.app_config for select using (true);
 * create policy "Admin update access" on public.app_config for all using (true);
 * alter publication supabase_realtime add table app_config;
 */

const INSPECTIONS_TABLE = 'inspections';
const USERS_TABLE = 'users';
const CONFIG_TABLE = 'app_config'; 
const PHOTOS_BUCKET = 'loco-photos';

const DEFAULT_USERS: User[] = [
  { id: 'admin-root', username: 'Admin1', hrmsId: 'ADMIN1', password: 'password', role: 'admin' },
  { id: 'staff-2', username: 'S. Kumar', hrmsId: 'KUMARS', password: 'password', role: 'technician' },
  { id: 'staff-3', username: 'R. Singh', hrmsId: 'SINGHR', password: 'password', role: 'supervisor' }
];

let globalInspectionsCallback: ((data: Inspection[]) => void) | null = null;
let cachedSettings: AppSettings = { backendMode: 'supabase', localServerUrl: '' };

const getLocalUrl = () => {
  let url = cachedSettings.localServerUrl?.trim() || '';
  if (!url) return '';
  // Auto-prefix http if missing
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'http://' + url;
  }
  return url.replace(/\/$/, '');
};

const isLocalMode = () => {
  const hasLocalFlag = cachedSettings.backendMode === 'local';
  const url = getLocalUrl();
  return hasLocalFlag && url.length > 0;
};

const getLocalHeaders = (extra: Record<string, string> = {}) => ({
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': '69420',
  ...extra
});

const ensureAdminExists = (users: User[]): User[] => {
  const hasAdmin = users.some(u => u.username === 'Admin1' || u.hrmsId === 'ADMIN1');
  if (!hasAdmin) {
    return [DEFAULT_USERS[0], ...users];
  }
  return users;
};

const mapRowToUser = (row: any): User => ({
  id: row.id,
  username: row.username,
  hrmsId: row.hrms_id || row.hrmsId,
  password: row.password,
  role: row.role
});

const mapRowToInspection = (row: any): Inspection => {
  let photoUrl = row.photoUrl || row.photo_url || '';
  const localBase = getLocalUrl();

  // If we are in local mode and the URL is relative (e.g. /photos/...), prefix it with the server IP
  if (isLocalMode() && photoUrl && !photoUrl.startsWith('http') && !photoUrl.startsWith('data:')) {
    const cleanPath = photoUrl.startsWith('/') ? photoUrl : `/${photoUrl}`;
    photoUrl = `${localBase}${cleanPath}`;
  }
  
  return {
    id: String(row.id),
    locoNumber: String(row.locoNumber || row.loco_number || 'Unknown'),
    baseShed: String(row.baseShed || row.base_shed || ''),
    schedule: String(row.schedule || ''),
    pantographNumber: String(row.pantographNumber || row.pantograph_number || ''),
    photoUrl,
    timestamp: row.timestamp || '',
    userId: String(row.userId || row.user_id || ''),
    syncStatus: (row.syncStatus || row.sync_status || 'synced') as SyncStatus,
    lastModified: Number(row.lastModified || row.last_modified || Date.now())
  };
};

export const storageService = {
  checkLocalServer: async (): Promise<boolean> => {
    if (!isLocalMode()) return true;
    try {
      const res = await fetch(`${getLocalUrl()}/api/status`, { 
        headers: getLocalHeaders(),
        signal: AbortSignal.timeout(3000),
        cache: 'no-store'
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  refreshInspections: async () => {
    if (!globalInspectionsCallback) return;
    if (isLocalMode()) {
      try {
        const res = await fetch(`${getLocalUrl()}/api/inspections`, { 
          headers: getLocalHeaders(),
          cache: 'no-store' 
        });
        if (res.ok) {
          const data = await res.json();
          globalInspectionsCallback(data.map(mapRowToInspection).sort((a: any, b: any) => b.lastModified - a.lastModified));
        }
      } catch (e) {
        console.error("Local Refresh failed", e);
      }
    } else {
      const { data } = await supabase.from(INSPECTIONS_TABLE).select('*');
      if (data) globalInspectionsCallback(data.map(mapRowToInspection).sort((a, b) => b.lastModified - a.lastModified));
    }
  },

  subscribeToSettings: (callback: (settings: AppSettings) => void) => {
    const fetchSettings = async () => {
      try {
        const { data, error } = await supabase.from(CONFIG_TABLE).select('*').eq('id', 'global').maybeSingle();
        if (!error && data) {
          cachedSettings = { 
            backendMode: data.backend_mode as any, 
            localServerUrl: data.local_url || '' 
          };
          callback(cachedSettings);
          // When settings arrive/change, immediately re-fetch inspections to fix image paths
          storageService.refreshInspections();
        }
      } catch (e: any) {
        console.warn("Global settings table unreachable. Using default Supabase mode.");
      }
    };
    
    fetchSettings();

    const channel = supabase.channel('global_config_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: CONFIG_TABLE }, (payload) => {
        const data = payload.new as any;
        if (data && data.id === 'global') {
          cachedSettings = { 
            backendMode: data.backend_mode as any, 
            localServerUrl: data.local_url || '' 
          };
          callback(cachedSettings);
          storageService.refreshInspections();
        }
      }).subscribe();

    return { unsubscribe: () => { supabase.removeChannel(channel); } };
  },

  updateGlobalSettings: async (settings: AppSettings) => {
    const { error } = await supabase.from(CONFIG_TABLE).upsert({
      id: 'global',
      backend_mode: settings.backendMode,
      local_url: settings.localServerUrl,
      updated_at: new Date().toISOString()
    });
    if (error) {
      if (error.message.includes('app_config') && error.message.includes('schema cache')) {
        throw new Error("SUPABASE_TABLE_MISSING");
      }
      throw error;
    }
  },

  subscribeToInspections: (callback: (inspections: Inspection[]) => void) => {
    globalInspectionsCallback = callback;
    
    const runUpdate = async () => {
      if (isLocalMode()) {
        try {
          const res = await fetch(`${getLocalUrl()}/api/inspections`, { headers: getLocalHeaders(), cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            callback(data.map(mapRowToInspection).sort((a: any, b: any) => b.lastModified - a.lastModified));
          }
        } catch (e) { console.error("Local poll failed", e); }
      } else {
        const { data } = await supabase.from(INSPECTIONS_TABLE).select('*');
        if (data) callback(data.map(mapRowToInspection).sort((a, b) => b.lastModified - a.lastModified));
      }
    };

    runUpdate();
    const interval = setInterval(runUpdate, 5000);

    const channel = supabase.channel('inspections_realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: INSPECTIONS_TABLE }, async () => {
        if (!isLocalMode()) await runUpdate();
      }).subscribe();

    return { 
      unsubscribe: () => { 
        clearInterval(interval); 
        globalInspectionsCallback = null; 
        supabase.removeChannel(channel);
      } 
    };
  },

  subscribeToUsers: (callback: (users: User[]) => void) => {
    const fetchUsers = async () => {
      try {
        const { data, error } = await supabase.from(USERS_TABLE).select('*');
        if (error) throw error;
        if (data && data.length > 0) {
          callback(ensureAdminExists(data.map(mapRowToUser)));
        } else {
          callback(DEFAULT_USERS);
        }
      } catch (e) {
        console.error("User fetch failed, providing defaults", e);
        callback(DEFAULT_USERS);
      }
    };
    
    fetchUsers();

    const channel = supabase.channel('users_real_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: USERS_TABLE }, async () => {
        const { data } = await supabase.from(USERS_TABLE).select('*');
        if (data) {
          callback(ensureAdminExists(data.map(mapRowToUser)));
        }
      }).subscribe();

    return { unsubscribe: () => { supabase.removeChannel(channel); } };
  },

  saveInspection: async (inspection: Inspection): Promise<void> => {
    if (isLocalMode()) {
      const response = await fetch(`${getLocalUrl()}/api/inspections`, {
        method: 'POST',
        headers: getLocalHeaders(),
        body: JSON.stringify({ ...inspection, syncStatus: 'synced' })
      });
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Server Error (${response.status}): ${text.slice(0, 100)}`);
      }
      await storageService.refreshInspections();
      return;
    }

    const fileName = `${inspection.id}.jpg`;
    const base64Data = inspection.photoUrl.split(',')[1];
    const binary = atob(base64Data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const { error: uploadError } = await supabase.storage.from(PHOTOS_BUCKET).upload(fileName, bytes, { contentType: 'image/jpeg', upsert: true });
    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage.from(PHOTOS_BUCKET).getPublicUrl(fileName);

    const { error: dbError } = await supabase.from(INSPECTIONS_TABLE).insert({
      id: inspection.id,
      loco_number: inspection.locoNumber,
      base_shed: inspection.baseShed,
      schedule: inspection.schedule,
      pantograph_number: inspection.pantographNumber,
      photo_url: publicUrl,
      timestamp: inspection.timestamp,
      user_id: inspection.userId,
      sync_status: 'synced',
      last_modified: Date.now()
    });

    if (dbError) throw dbError;
    await storageService.refreshInspections();
  },

  deleteInspection: async (id: string): Promise<void> => {
    if (isLocalMode()) {
      const response = await fetch(`${getLocalUrl()}/api/inspections/${id}`, { 
        method: 'DELETE',
        headers: getLocalHeaders()
      });
      if (!response.ok) throw new Error(`Delete failed: ${response.status}`);
      await storageService.refreshInspections();
      return;
    }
    await supabase.from(INSPECTIONS_TABLE).delete().eq('id', id);
    await storageService.refreshInspections();
  },

  saveUser: async (user: User) => {
    const { error } = await supabase.from(USERS_TABLE).insert({
      id: user.id, username: user.username, hrms_id: user.hrmsId, password: user.password, role: user.role
    });
    if (error) throw error;
  },

  updateUser: async (userId: string, updates: Partial<User>) => {
    const dbUpdates: any = {};
    if (updates.username) dbUpdates.username = updates.username;
    if (updates.hrmsId) dbUpdates.hrms_id = updates.hrmsId;
    if (updates.password) dbUpdates.password = updates.password;
    if (updates.role) dbUpdates.role = updates.role;
    const { error } = await supabase.from(USERS_TABLE).update(dbUpdates).eq('id', userId);
    if (error) throw error;
  },

  deleteUser: async (userId: string) => {
    await supabase.from(USERS_TABLE).delete().eq('id', userId);
  }
};