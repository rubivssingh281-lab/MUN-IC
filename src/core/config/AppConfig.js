import { generateNonce } from '../security/SecurityGuard';
import { SESSION_CONFIG } from '../security/SecurityGuard';

export const AppConfig = {
  NONCE: generateNonce(),
  SESSION: SESSION_CONFIG,
  ...