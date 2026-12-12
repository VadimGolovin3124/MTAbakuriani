import { AsyncLocalStorage } from 'node:async_hooks';
import type { HouseId } from '../../lib/houses';
import type { Guest } from './guest-auth';

export const requestContext = new AsyncLocalStorage<{
  request: Request;
  firebaseProjectId?: string;
  ownerUid?: string;
  house: HouseId;
  database: D1Database;
  commonDatabase: D1Database;
  identity?: Promise<Guest | null>;
}>();
