import type { Change } from '@homebase/core';
import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider, browserLocalPersistence, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, indexedDBLocalPersistence, initializeAuth,
  onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail, signInWithEmailAndPassword, signOut,
} from 'firebase/auth';
import {
  Timestamp, collection, connectFirestoreEmulator, disableNetwork, doc, enableNetwork, getDocs, initializeFirestore, limit, onSnapshot, query, serverTimestamp, where, writeBatch,
} from 'firebase/firestore';

// The only file that knows Firebase, so that another service could take its place. It is loaded only for people with an
// account. Each record is a document with its text, and when the server got it.

const BATCH = 400; // Firestore takes at most 500 at once
const OVERLAP_MS = 60_000; // what was written at the same moment can show up a little later

export interface User { id: string; email: string }
export interface Arrived { changes: Change[]; since: number }

// Firebase Hosting has the settings of its project at this address. They are not secret; firestore.rules guards the data.
async function connect() {
  const answer = await fetch('/__/firebase/init.json');
  const config = answer.ok && answer.headers.get('content-type')?.includes('json') ? await answer.json() : null;
  if (!config?.projectId) throw new Error('Accounts only work on the Homebase website.');
  const app = initializeApp(config);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = initializeFirestore(app, {}); // it keeps nothing on the device, because the app does that itself
  if (config.projectId.startsWith('demo-')) { // for tests, on this computer only
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }
  return { auth, db };
}
const { auth, db } = await connect();

const records = (user: string) => collection(db, 'users', user, 'records');
const nameOf = (key: string) => encodeURIComponent(key); // a name can't contain a slash

export const onUser = (listener: (user: User | null) => void) =>
  onAuthStateChanged(auth, user => listener(user && { id: user.uid, email: user.email ?? '' }));
export const signIn = (email: string, password: string) => signInWithEmailAndPassword(auth, email, password);
export const signUp = (email: string, password: string) => createUserWithEmailAndPassword(auth, email, password);
export const resetPassword = (email: string) => sendPasswordResetEmail(auth, email);
export const leave = () => signOut(auth);

// Deletes everything in the account and then the account.
export async function deleteAccount(password: string) {
  const user = auth.currentUser!;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, password));
  for (;;) {
    const { docs } = await getDocs(query(records(user.uid), limit(BATCH)));
    if (!docs.length) break;
    const batch = writeBatch(db);
    docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
  }
  await deleteUser(user);
}

// Resolves when the server has them, which can take until the device is online again.
export async function write(user: string, changes: readonly Change[]) {
  const batch = writeBatch(db);
  for (const { key, text } of changes) batch.set(doc(records(user), nameOf(key)), { text, at: serverTimestamp() });
  await batch.commit();
}
export const MOST_AT_ONCE = BATCH;

// Drops the connection and makes a new one. What is listened to and what is being written goes on.
export async function reconnect() {
  await disableNetwork(db);
  await enableNetwork(db);
}

// First everything newer than `since`, and then each change as it happens. Returns how to stop.
export function listen(user: string, since: number, onArrived: (arrived: Arrived) => void, onOnline: (online: boolean) => void, onProblem: (e: unknown) => void) {
  const newer = query(records(user), where('at', '>=', Timestamp.fromMillis(Math.max(0, since - OVERLAP_MS))));
  let first = true;
  return onSnapshot(newer, { includeMetadataChanges: true }, all => {
    onOnline(!all.metadata.fromCache);
    if (first && all.metadata.fromCache) return; // not yet from the server
    const docs = first ? all.docs : all.docChanges({ includeMetadataChanges: true }).filter(c => c.type !== 'removed').map(c => c.doc);
    const came = docs.filter(d => !d.metadata.hasPendingWrites); // the others are on their way there
    if (!first && !came.length) return;
    first = false;
    onArrived({
      changes: came.map(d => ({ key: decodeURIComponent(d.id), text: d.data().text as string | null })),
      since: Math.max(0, ...came.map(d => (d.data().at as Timestamp).toMillis())),
    });
  }, onProblem);
}
