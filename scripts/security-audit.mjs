// Security Audit Script
import { checkDependencyVulnerabilities, logSecurityEvent } from '../src/core/security/SecurityGuard';

console.log('Running security audit...\n');

const audit = checkDependencyVulnerabilities();
const auditResult = audit.runAudit();
console.log('Audit Status:', auditResult.status);
console.log('Message:', auditResult.message);

// Log audit completion
logSecurityEvent('AUDIT_COMPLETE', { timestamp: new Date().toISOString() });
// Security Audit Script
import { checkDependencyVulnerabilities, logSecurityEvent } from '../src/core/security/SecurityGuard';

console.log('Running security audit...\n');

const audit = checkDependencyVulnerabilities();
const auditResult = audit.runAudit();
console.log('Audit Status:', auditResult.status);
console.log('Message:', auditResult.message);

// Log audit completion
logSecurityEvent('AUDIT_COMPLETE', { timestamp: new Date().toISOString() });