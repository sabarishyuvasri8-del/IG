import { storage } from '@forge/api';
import { RecommendedAction } from '../types/index.js';

export interface AuditLogEntry {
  id: string;
  actionId: string;
  actionType: string;
  targetKey: string;
  executedBy: string;
  executedAt: string;
  status: 'SUCCESS' | 'FAILED' | 'REJECTED';
  details?: string;
}

export class StorageService {
  private isLiveEnvironment(): boolean {
    return process.env.NODE_ENV !== 'test' && typeof storage?.get === 'function';
  }

  private memoryAuditLogs: AuditLogEntry[] = [
    {
      id: 'audit-1',
      actionId: 'init-001',
      actionType: 'SYSTEM_INITIALIZATION',
      targetKey: 'SENTINEL_CORE',
      executedBy: 'System',
      executedAt: new Date(Date.now() - 3600000).toISOString(),
      status: 'SUCCESS',
      details: 'SENTINEL Risk Intelligence platform initialized.'
    }
  ];

  async recordActionAudit(entry: AuditLogEntry): Promise<void> {
    if (!this.isLiveEnvironment()) {
      this.memoryAuditLogs.unshift(entry);
      return;
    }

    try {
      const logs = (await storage.get('sentinel_audit_logs')) || [];
      logs.unshift(entry);
      // Keep most recent 100 entries to observe Forge storage bounds
      await storage.set('sentinel_audit_logs', logs.slice(0, 100));
    } catch (err) {
      console.error('Error writing audit log to Forge storage:', err);
      this.memoryAuditLogs.unshift(entry);
    }
  }

  async getAuditLogs(): Promise<AuditLogEntry[]> {
    if (!this.isLiveEnvironment()) {
      return this.memoryAuditLogs;
    }

    try {
      const logs = await storage.get('sentinel_audit_logs');
      return logs || this.memoryAuditLogs;
    } catch (err) {
      console.error('Error reading audit logs from Forge storage:', err);
      return this.memoryAuditLogs;
    }
  }
}

export const storageService = new StorageService();

