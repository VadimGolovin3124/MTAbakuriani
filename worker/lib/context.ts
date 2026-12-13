import { AsyncLocalStorage } from 'node:async_hooks';
import type { HouseId } from '../../lib/houses';
import type { Guest, FirebaseIdentity } from './guest-auth';

export const requestContext = new AsyncLocalStorage<{
  request: Request;
  firebaseProjectId?: string;
  ownerUid?: string;
  house: HouseId;
  databases: Record<HouseId,D1Database>;
  telegram?: { token:string; chat:string };
  database: D1Database;
  commonDatabase: D1Database;
  verified?: FirebaseIdentity | null;
  identity?: Promise<Guest | null>;
}>();
