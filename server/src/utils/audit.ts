import { AuditLog } from '../models/Content.js';
import { generateId, stamp } from './http.js';

export async function recordAudit(actor: string, action: string, target: string): Promise<void> {
  try {
    await AuditLog.create({
      id: generateId('aud'),
      actor: actor || 'System',
      action,
      target,
      timestamp: stamp(),
    });
  } catch {
    // Audit failures must never break primary requests
  }
}
