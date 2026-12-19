import fs from 'fs';
import path from 'path';

export interface AuditRecord {
  id: string;
  actionId: string;
  actionType: string;
  targetKey: string;
  executedBy: string;
  executedAt: string;
  status: 'SUCCESS' | 'FAILED';
  details: string;
  resultRef?: string;
  sourceClient: string;
}

export class AuditStorage {
  private logFilePath: string;
  private records: AuditRecord[] = [];

  constructor() {
    this.logFilePath = path.resolve(process.cwd(), '.sentinel_audit_log.json');
    this.loadFromDisk();
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(this.logFilePath)) {
        const raw = fs.readFileSync(this.logFilePath, 'utf8');
        this.records = JSON.parse(raw);
      } else {
        // Initialize with default baseline record
        this.records = [
          {
            id: 'audit-init-001',
            actionId: 'act-init',
            actionType: 'REQUEST_REVIEW',
            targetKey: 'AUTH-104',
            executedBy: 'Elena Rostova (Lead)',
            executedAt: new Date(Date.now() - 3600000).toISOString(),
            status: 'SUCCESS',
            details: 'Initial InfoSec architectural review scheduled per ADR-014.',
            resultRef: 'ATLAS-1042',
            sourceClient: 'SENTINEL_CORE'
          }
        ];
        this.saveToDisk();
      }
    } catch {
      this.records = [];
    }
  }

  private saveToDisk() {
    try {
      const tempPath = `${this.logFilePath}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.records, null, 2), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tempPath, this.logFilePath);
    } catch (err) {
      console.error('Failed to write audit log to disk:', err);
    }
  }

  public recordAction(entry: Omit<AuditRecord, 'id' | 'executedAt'>): AuditRecord {
    const record: AuditRecord = {
      ...entry,
      id: `mcp-audit-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
      executedAt: new Date().toISOString()
    };
    this.records.unshift(record);
    this.saveToDisk();
    return record;
  }

  public getRecords(limit = 50): AuditRecord[] {
    return this.records.slice(0, limit);
  }
}

export const auditStorage = new AuditStorage();

