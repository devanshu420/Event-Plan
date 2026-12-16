import AuditLog from '../models/AuditLog.js';

export async function recordAuditLog({
  req = null,
  actorId = null,
  actorRole = 'SYSTEM',
  action,
  targetType,
  targetId = '',
  details = {},
}) {
  try {
    await AuditLog.create({
      actorId: actorId || req?.user?.id || null,
      actorRole: actorRole || req?.user?.role || 'SYSTEM',
      action,
      targetType,
      targetId: String(targetId || ''),
      details,
      ip: req?.ip || '',
      userAgent: req?.headers?.['user-agent'] || '',
    });
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[AuditLog] Failed to record audit log:', error.message);
    }
  }
}
