import { base44 } from "@/api/base44Client";

/**
 * Log audit trail for sensitive data access
 * @param {Object} params - Audit log parameters
 * @param {string} params.action - Type of action performed
 * @param {string} params.patientId - Patient ID whose data was accessed
 * @param {string} params.patientName - Patient name for reference
 * @param {string} params.resourceId - Specific resource ID
 * @param {string} params.resourceType - Type of resource
 * @param {string} params.details - Additional details
 */
export async function logAudit({ 
  action, 
  patientId = null, 
  patientName = null, 
  resourceId = null, 
  resourceType = null, 
  details = null 
}) {
  try {
    const user = await base44.auth.me();
    
    await base44.entities.AuditLog.create({
      action,
      user_email: user.email,
      user_role: user.role,
      patient_id: patientId,
      patient_name: patientName,
      resource_id: resourceId,
      resource_type: resourceType,
      details,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    // Silent fail - don't block user actions if audit logging fails
    console.error('Audit log error:', error);
  }
}