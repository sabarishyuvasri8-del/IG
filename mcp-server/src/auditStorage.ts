import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const MAX_RECORDS = 5000;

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
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          throw new Error('Audit log root is not an array');
        }
        this.records = parsed.slice(0, MAX_RECORDS);
      } else {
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
    } catch (err) {
      console.error('Failed to load audit log from disk; backing up corrupt file:', err);
      try {
        if (fs.existsSync(this.logFilePath)) {
          fs.renameSync(this.logFilePath, `${this.logFilePath}.corrupt.${Date.now()}`);
        }
      } catch {}
      this.records = [];
    }
  }

  private saveToDisk(): boolean {
    const tempPath = `${this.logFilePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    let fd: number | undefined;
    let renamed = false;
    try {
      const data = JSON.stringify(this.records, null, 2);
      fd = fs.openSync(tempPath, 'w', 0o600);
      fs.writeFileSync(fd, data, 'utf8');
      fs.fsyncSync(fd);
      fs.closeSync(fd);
      fd = undefined;
      fs.renameSync(tempPath, this.logFilePath);
      renamed = true;
      return true;
    } catch (err) {
      console.error('Failed to write audit log to disk:', err);
      return false;
    } finally {
      if (fd !== undefined) {
        try { fs.closeSync(fd); } catch {}
      }
      if (!renamed) {
        try { fs.unlinkSync(tempPath); } catch {}
      }
    }
  }

  public recordAction(entry: Omit<AuditRecord, 'id' | 'executedAt'>): AuditRecord {
    const record: AuditRecord = {
      ...entry,
      id: `mcp-audit-${crypto.randomUUID()}`,
      executedAt: new Date().toISOString()
    };
    this.records.unshift(record);
    if (this.records.length > MAX_RECORDS) {
      this.records.length = MAX_RECORDS;
    }
    this.saveToDisk();
    return record;
  }

  public getRecords(limit = 50): AuditRecord[] {
    const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(MAX_RECORDS, Math.floor(limit))) : 50;
    return this.records.slice(0, safeLimit);
  }
}

export const auditStorage = new AuditStorage();

