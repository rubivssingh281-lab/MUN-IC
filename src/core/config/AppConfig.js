import { generateNonce } from '../security/SecurityGuard';

export const AppConfig = {
  NONCE: generateNonce(),
  ...