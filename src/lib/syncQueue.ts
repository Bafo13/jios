import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';

const QUEUE_STORAGE_KEY = 'jios_sync_queue';

export type SyncActionMethod = 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface SyncAction {
  id: string;
  endpoint: string;
  method: SyncActionMethod;
  payload: any;
  local_files?: string[];
  created_at: string;
  attempts: number;
  status: 'pending' | 'processing' | 'failed';
}

class SyncQueue {
  private isProcessing = false;

  async enqueue(action: Omit<SyncAction, 'id' | 'created_at' | 'attempts' | 'status'>): Promise<void> {
    const queue = await this.getQueue();
    
    const newAction: SyncAction = {
      ...action,
      id: Math.random().toString(36).substring(2, 15),
      created_at: new Date().toISOString(),
      attempts: 0,
      status: 'pending',
    };

    queue.push(newAction);
    await this.saveQueue(queue);
    
    // Attempt to process immediately if added
    this.processQueue();
  }

  async getQueue(): Promise<SyncAction[]> {
    try {
      const stored = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  private async saveQueue(queue: SyncAction[]): Promise<void> {
    await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  }

  async processQueue(): Promise<void> {
    if (this.isProcessing) return;
    
    const queue = await this.getQueue();
    const pendingActions = queue.filter(a => a.status === 'pending' || a.status === 'failed');
    
    if (pendingActions.length === 0) return;

    this.isProcessing = true;
    
    // Sort by created_at to maintain order of operations
    pendingActions.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    for (const action of pendingActions) {
      action.status = 'processing';
      action.attempts += 1;
      await this.saveQueue(queue);

      try {
        // In Sprint 1/2, we simulate API execution against Supabase REST
        // For custom endpoints, you'd use fetch() with the session token.
        // For standard Supabase tables, we can parse the endpoint string (e.g. "table/tasks")
        
        let success = false;
        
        // This is a naive router for the sync queue. 
        // In later sprints, this will route to Hono workers or specific Supabase tables
        if (action.endpoint.startsWith('table/')) {
          const table = action.endpoint.split('/')[1];
          
          if (action.method === 'POST') {
            const { error } = await supabase.from(table).insert(action.payload);
            if (!error) success = true;
          } else if (action.method === 'PATCH' || action.method === 'PUT') {
            // Assumes payload includes an 'id' for updates
            const { error } = await supabase.from(table).update(action.payload).eq('id', action.payload.id);
            if (!error) success = true;
          } else if (action.method === 'DELETE') {
            const { error } = await supabase.from(table).delete().eq('id', action.payload.id);
            if (!error) success = true;
          }
        }

        if (success) {
          // Remove from queue on success
          const index = queue.findIndex(a => a.id === action.id);
          if (index !== -1) {
            queue.splice(index, 1);
            await this.saveQueue(queue);
          }
        } else {
          throw new Error('Action failed');
        }

      } catch (err) {
        console.error(`[SyncQueue] Action ${action.id} failed:`, err);
        // Revert status to failed and keep in queue
        const index = queue.findIndex(a => a.id === action.id);
        if (index !== -1) {
          queue[index].status = 'failed';
          await this.saveQueue(queue);
        }
      }
    }

    this.isProcessing = false;
  }

  // Called explicitly by NetInfo listener
  async flush(): Promise<void> {
    await this.processQueue();
  }
}

export const syncQueue = new SyncQueue();
