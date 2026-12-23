'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { INITIAL_BQMS_STATE } from './bqms-data';
import { auth, db, googleProvider } from './firebase';
import { handleFirestoreError, OperationType } from './firestore-errors';
import type {
  AuditLogEntry,
  BQMSBroadcastEvent,
  BQMSState,
  HistoryRecord,
  QueueTicket,
  ServiceCategory,
  StaffRole,
  StaffSession,
  StaffUser,
} from './types';

const STORAGE_KEY = 'umbra-bqms-state-v1';
const SYNC_META_KEY = 'umbra-bqms-sync-meta-v1';
const EVENT_KEY = 'bqms-queue-event';
const CHANNEL_NAME = 'bqms-queue';
const MAX_CALLING_BLOCKS = 4;

interface SyncMeta {
  counterTs: Record<string, number>;
  ticketStatus: Record<string, { status: QueueTicket['status']; ts: number }>;
}

const EMPTY_SYNC_META: SyncMeta = {
  counterTs: {},
  ticketStatus: {},
};

const TERMINAL_STATUSES = new Set<QueueTicket['status']>(['Completed', 'No-Show']);
const WAITING_STATUSES = new Set<QueueTicket['status']>(['Waiting', 'Next', 'Transferred']);

function readSyncMeta(): SyncMeta {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY);
    if (!raw) return { counterTs: {}, ticketStatus: {} };
    const parsed = JSON.parse(raw) as Partial<SyncMeta>;
    return {
      counterTs: parsed.counterTs && typeof parsed.counterTs === 'object' ? parsed.counterTs : {},
      ticketStatus:
        parsed.ticketStatus && typeof parsed.ticketStatus === 'object' ? parsed.ticketStatus : {},
    };
  } catch {
    return { counterTs: {}, ticketStatus: {} };
  }
}

function writeSyncMeta(meta: SyncMeta) {
  try {
    // Bound stored entries so localStorage stays lean
    const ticketEntries = Object.entries(meta.ticketStatus)
      .sort((a, b) => b[1].ts - a[1].ts)
      .slice(0, 120);
    const bounded: SyncMeta = {
      counterTs: meta.counterTs,
      ticketStatus: Object.fromEntries(ticketEntries),
    };
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(bounded));
  } catch {
    // Ignore storage errors
  }
}

function toTimestampMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return 0;
}

function resolveShortServiceName(
  services: ServiceCategory[],
  prefixOrTicket: string,
  fallback?: string
): string {
  const prefix = prefixOrTicket.includes('-') ? prefixOrTicket.split('-')[0] : prefixOrTicket;
  const matched = services.find((s) => s.prefix.toUpperCase() === prefix.toUpperCase());
  if (matched) return matched.kioskTitleEn;
  if (fallback && fallback.trim().length > 0 && fallback !== 'Calling...' && fallback !== 'Open') {
    return fallback;
  }
  return 'General Service';
}

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || 'id';
}

function playTwoToneChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.6);
    });
  } catch {
    // Ignore autoplay errors
  }
}

interface BQMSContextValue {
  state: BQMSState;
  hydrated: boolean;
  firebaseUser: User | null;
  authReady: boolean;
  lastCallEventTs: number;
  toggleDarkMode: () => void;
  setSession: (session: StaffSession) => void;
  signInWithGoogleStaff: (role: StaffRole, branchCode: string, branchName: string) => Promise<void>;
  signOutStaff: () => Promise<void>;
  seedInitialCloudData: () => Promise<void>;
  issueKioskTicket: (prefix: string) => QueueTicket;
  callNextCustomer: (counter?: string) => QueueTicket | null;
  markInService: (counter?: string) => void;
  completeActiveService: (durationSeconds: number) => void;
  skipActiveTicket: () => void;
  transferActiveTicket: (targetServiceName: string, targetCounter: string) => void;
  addStaffUser: (user: Omit<StaffUser, 'id'>) => void;
  addServiceCategory: (
    service: Omit<
      ServiceCategory,
      'id' | 'waitingBase' | 'servingBase' | 'completedBase' | 'avgWait' | 'slaStatus'
    >
  ) => void;
  updateServiceCategory: (
    id: string,
    patch: Partial<
      Pick<
        ServiceCategory,
        'name' | 'slaTarget' | 'kioskWait' | 'assignedCounters' | 'kioskStatus' | 'showOnKiosk' | 'isPriority'
      >
    >
  ) => void;
  clearNewFlags: () => void;
}

const BQMSContext = createContext<BQMSContextValue | null>(null);

export function BQMSProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BQMSState>(INITIAL_BQMS_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [lastCallEventTs, setLastCallEventTs] = useState(0);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const eventCounterRef = useRef(10);
  const stateRef = useRef<BQMSState>(INITIAL_BQMS_STATE);
  const syncMetaRef = useRef<SyncMeta>(EMPTY_SYNC_META);
  const hasRemoteTicketsRef = useRef(false);
  const remoteCallingTicketsRef = useRef<Set<string>>(new Set());

  const recordLocalCounterUpdate = useCallback((counter: string, ts = Date.now()) => {
    syncMetaRef.current = {
      ...syncMetaRef.current,
      counterTs: { ...syncMetaRef.current.counterTs, [counter]: ts },
    };
    writeSyncMeta(syncMetaRef.current);
  }, []);

  const recordLocalTicketStatus = useCallback(
    (ticketId: string, status: QueueTicket['status'], ts = Date.now()) => {
      syncMetaRef.current = {
        ...syncMetaRef.current,
        ticketStatus: {
          ...syncMetaRef.current.ticketStatus,
          [ticketId]: { status, ts },
        },
      };
      writeSyncMeta(syncMetaRef.current);
    },
    []
  );

  const syncTicketToFirestore = useCallback(
    (
      ticket: QueueTicket,
      status: QueueTicket['status'],
      extra: { counter?: string; calledAt?: string; serviceDuration?: string } = {}
    ) => {
      if (!auth.currentUser) return;
      const ticketDocId = sanitizeId(ticket.id);
      const ref = doc(db, 'tickets', ticketDocId);
      const patch: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };
      if (extra.counter !== undefined) patch.counter = extra.counter.slice(0, 16);
      if (extra.calledAt !== undefined) patch.calledAt = extra.calledAt.slice(0, 24);
      if (extra.serviceDuration !== undefined) {
        patch.serviceDuration = extra.serviceDuration.slice(0, 24);
      }

      updateDoc(ref, patch).catch((err: { code?: string }) => {
        if (err?.code === 'not-found') {
          setDoc(ref, {
            number: ticket.number.slice(0, 16),
            prefix: ticket.prefix.slice(0, 4).toUpperCase(),
            service: ticket.service.slice(0, 80),
            serviceMm: (ticket.serviceMm || '').slice(0, 120),
            status,
            branchCode: (ticket.branchCode || 'YGN-01').slice(0, 16),
            waitTime: (ticket.waitTime || '02m 00s').slice(0, 24),
            issuedAt: (ticket.issuedAt || formatCurrentTime()).slice(0, 24),
            ...(extra.counter ? { counter: extra.counter.slice(0, 16) } : {}),
            ...(extra.calledAt ? { calledAt: extra.calledAt.slice(0, 24) } : {}),
            ...(extra.serviceDuration
              ? { serviceDuration: extra.serviceDuration.slice(0, 24) }
              : {}),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }
      });
    },
    []
  );

  const persistAndBroadcast = useCallback(
    (next: BQMSState, extraEvent?: BQMSBroadcastEvent) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      const syncMsg: BQMSBroadcastEvent = {
        type: 'STATE_SYNC',
        state: next,
        ts: Date.now(),
      };
      try {
        channelRef.current?.postMessage(syncMsg);
        if (extraEvent) {
          channelRef.current?.postMessage(extraEvent);
        }
      } catch {
        // Ignore broadcast errors
      }
      try {
        localStorage.setItem(EVENT_KEY, JSON.stringify(extraEvent ?? syncMsg));
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Hydrate initial state from localStorage
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        syncMetaRef.current = readSyncMeta();
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<BQMSState>;
          if (parsed && Array.isArray(parsed.services) && Array.isArray(parsed.branches)) {
            const merged: BQMSState = {
              ...INITIAL_BQMS_STATE,
              ...parsed,
              session: parsed.session ?? INITIAL_BQMS_STATE.session,
              ticketCounters: {
                ...INITIAL_BQMS_STATE.ticketCounters,
                ...(parsed.ticketCounters ?? {}),
              },
            };
            stateRef.current = merged;
            setState(merged);
            document.documentElement.classList.toggle('dark', merged.darkMode);
          }
        }
      } catch {
        // Fallback to initial seed state
      }
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Keep stateRef synchronized with committed state
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Live Firestore sync for public non-PII queue tickets & counters (bounded with limit)
  const branchCode = state.session.branchCode || 'YGN-01';
  useEffect(() => {
    if (!authReady) return;
    const countersQuery = query(
      collection(db, 'counters'),
      where('status', 'in', ['serving', 'calling', 'ready', 'break']),
      limit(20)
    );
    const unsubscribeCounters = onSnapshot(
      countersQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        const meta = syncMetaRef.current;
        const remoteCounters = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            counter: String(data.counter),
            label: String(data.label),
            status: data.status as 'serving' | 'calling' | 'ready' | 'break',
            ticket: String(data.ticket),
            prefixLabel: data.prefixLabel ? String(data.prefixLabel) : undefined,
            staffName: data.staffName ? String(data.staffName) : undefined,
            updatedAtMs: toTimestampMs(data.updatedAt),
          };
        });
        remoteCounters.sort((a, b) => a.counter.localeCompare(b.counter));

        const prev = stateRef.current;
        let shouldChime = false;
        const mergedCounterMap = new Map(
          prev.counterStates.map((c) => [c.counter, c])
        );
        const countersClearedFromCalling = new Set<string>();
        const remoteCallingFromCounters: Array<{
          counter: string;
          ticket: string;
          service: string;
          updatedAtMs: number;
        }> = [];

        remoteCounters.forEach((rc) => {
          const localTs = meta.counterTs[rc.counter] ?? 0;
          // Keep newer local transition if Firestore hasn't caught up yet (e.g., demo login without Google auth)
          if (localTs > 0 && rc.updatedAtMs <= localTs) {
            return;
          }
          // Firestore caught up or is newer: clear stale local timestamp override
          if (localTs > 0 && rc.updatedAtMs > localTs) {
            delete syncMetaRef.current.counterTs[rc.counter];
            writeSyncMeta(syncMetaRef.current);
          }

          mergedCounterMap.set(rc.counter, {
            counter: rc.counter,
            label: rc.label,
            status: rc.status,
            ticket: rc.ticket,
            prefixLabel: rc.prefixLabel,
            staffName: rc.staffName,
          });

          if (rc.status === 'calling' && rc.ticket && rc.ticket !== 'READY') {
            remoteCallingFromCounters.push({
              counter: rc.counter,
              ticket: rc.ticket,
              service: resolveShortServiceName(prev.services, rc.ticket, rc.prefixLabel),
              updatedAtMs: rc.updatedAtMs,
            });
          } else if (rc.status === 'serving' || rc.status === 'ready' || rc.status === 'break') {
            countersClearedFromCalling.add(rc.counter);
          }
        });

        let nextCallingQueue = [...prev.callingQueue];
        // Remove counters that Firestore explicitly transitioned out of 'calling'
        if (countersClearedFromCalling.size > 0) {
          nextCallingQueue = nextCallingQueue.filter(
            (q) => !countersClearedFromCalling.has(q.counter)
          );
        }

        // Add/refresh counters that Firestore marks as 'calling'
        remoteCallingFromCounters
          .sort((a, b) => a.updatedAtMs - b.updatedAtMs)
          .forEach((item) => {
            const existing = nextCallingQueue.find((q) => q.counter === item.counter);
            if (existing && existing.ticket === item.ticket) {
              return;
            }
            eventCounterRef.current += 1;
            shouldChime = true;
            nextCallingQueue = [
              ...nextCallingQueue.filter((q) => q.counter !== item.counter),
              {
                counter: item.counter,
                ticket: item.ticket,
                service: item.service,
                isNew: true,
                eventId: eventCounterRef.current,
              },
            ];
          });

        if (nextCallingQueue.length > MAX_CALLING_BLOCKS) {
          nextCallingQueue = nextCallingQueue.slice(
            nextCallingQueue.length - MAX_CALLING_BLOCKS
          );
        }

        const nextCounters = Array.from(mergedCounterMap.values()).sort((a, b) =>
          a.counter.localeCompare(b.counter)
        );

        const nextState: BQMSState = {
          ...prev,
          counterStates: nextCounters,
          callingQueue: nextCallingQueue,
        };
        stateRef.current = nextState;
        setState(nextState);
        if (shouldChime) {
          setLastCallEventTs(Date.now());
          playTwoToneChime();
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'counters');
        } catch {
          // Non-fatal fallback to local state when rules deny or offline
        }
      }
    );

    const ticketsQuery = query(
      collection(db, 'tickets'),
      where('branchCode', '==', branchCode),
      limit(50)
    );
    const unsubscribeTickets = onSnapshot(
      ticketsQuery,
      (snapshot) => {
        if (snapshot.empty) return;
        hasRemoteTicketsRef.current = true;
        const meta = syncMetaRef.current;

        const allTickets = snapshot.docs.map((d) => {
          const data = d.data();
          const createdAtMs = toTimestampMs(data.createdAt);
          const updatedAtMs = toTimestampMs(data.updatedAt) || createdAtMs;
          const ticket: QueueTicket = {
            id: d.id,
            number: String(data.number),
            prefix: String(data.prefix),
            service: String(data.service),
            serviceMm: data.serviceMm ? String(data.serviceMm) : undefined,
            waitTime: data.waitTime ? String(data.waitTime) : '02m 00s',
            status: data.status as QueueTicket['status'],
            issuedAt: String(data.issuedAt),
            calledAt: data.calledAt ? String(data.calledAt) : undefined,
            serviceDuration: data.serviceDuration ? String(data.serviceDuration) : undefined,
            branchCode: String(data.branchCode),
            counter: data.counter ? String(data.counter) : undefined,
          };
          return { ticket, createdAtMs, updatedAtMs };
        });

        const prev = stateRef.current;

        // Filter waiting tickets, respecting newer local transitions (when demo/unauthenticated teller acted locally)
        const remoteWaiting = allTickets
          .filter(({ ticket, updatedAtMs }) => {
            if (!WAITING_STATUSES.has(ticket.status)) return false;
            const localOverride = meta.ticketStatus[ticket.id];
            if (localOverride && localOverride.ts >= updatedAtMs && !WAITING_STATUSES.has(localOverride.status)) {
              return false;
            }
            if (
              prev.activeTicket?.id === ticket.id &&
              (prev.activeTicket.status === 'Calling' || prev.activeTicket.status === 'Serving')
            ) {
              return false;
            }
            if (
              prev.callingQueue.some(
                (q) => q.ticket === ticket.number && (!ticket.counter || q.counter === ticket.counter)
              )
            ) {
              return false;
            }
            return true;
          })
          .sort((a, b) => {
            const aPriority = a.ticket.prefix === 'P' ? 0 : 1;
            const bPriority = b.ticket.prefix === 'P' ? 0 : 1;
            if (aPriority !== bPriority) return aPriority - bPriority;
            return a.createdAtMs - b.createdAtMs;
          })
          .map(({ ticket }) => ticket);

        // Preserve any purely local waiting tickets (e.g. seed tickets or offline-issued tickets not yet in Firestore)
        const remoteIds = new Set(allTickets.map(({ ticket }) => ticket.id));
        const localOnlyWaiting = prev.waitingQueue.filter((t) => {
          if (remoteIds.has(t.id)) return false;
          const localOverride = meta.ticketStatus[t.id];
          if (localOverride && !WAITING_STATUSES.has(localOverride.status)) return false;
          return true;
        });

        const combinedWaiting = [...remoteWaiting, ...localOnlyWaiting].map((t, i) => ({
          ...t,
          status:
            i === 0
              ? ('Next' as const)
              : t.status === 'Transferred'
              ? ('Transferred' as const)
              : ('Waiting' as const),
        }));

        // Derive calling tickets from Firestore so Display updates live when Teller calls a ticket on any device
        const remoteCallingDocs = allTickets
          .filter(({ ticket, updatedAtMs }) => {
            if (ticket.status !== 'Calling') return false;
            const localOverride = meta.ticketStatus[ticket.id];
            if (
              localOverride &&
              localOverride.ts >= updatedAtMs &&
              (localOverride.status === 'Serving' || TERMINAL_STATUSES.has(localOverride.status))
            ) {
              return false;
            }
            return true;
          })
          .sort((a, b) => a.updatedAtMs - b.updatedAtMs);

        // Track tickets previously known as Calling in Firestore so we remove them when moved to Serving/Completed
        const nextRemoteCallingIds = new Set(remoteCallingDocs.map(({ ticket }) => ticket.id));
        const nextRemoteCallingKeys = new Set(
          remoteCallingDocs.map(({ ticket }) => `${ticket.counter || '03'}:${ticket.number}`)
        );
        const remoteCompletedTickets = new Set(
          allTickets
            .filter(
              ({ ticket }) =>
                ticket.status === 'Serving' || TERMINAL_STATUSES.has(ticket.status)
            )
            .map(({ ticket }) => ticket.number)
        );

        let shouldChime = false;
        let nextCallingQueue = prev.callingQueue.filter((q) => {
          // Drop entries whose ticket moved to Serving/Completed/No-Show in Firestore
          const key = `${q.counter}:${q.ticket}`;
          if (remoteCompletedTickets.has(q.ticket) && !nextRemoteCallingKeys.has(key)) {
            const localOverrideTs = meta.counterTs[q.counter] ?? 0;
            // Only keep if there is a fresh local call on this counter
            const docMatch = allTickets.find(({ ticket }) => ticket.number === q.ticket);
            if (!docMatch || docMatch.updatedAtMs > localOverrideTs) {
              return false;
            }
          }
          // Drop entries that were previously remote Calling and are no longer Calling
          if (remoteCallingTicketsRef.current.has(key) && !nextRemoteCallingKeys.has(key)) {
            return false;
          }
          return true;
        });

        remoteCallingDocs.forEach(({ ticket }) => {
          const counter = ticket.counter || '03';
          const serviceShort = resolveShortServiceName(prev.services, ticket.prefix, ticket.service);
          const existing = nextCallingQueue.find((q) => q.counter === counter);
          if (existing && existing.ticket === ticket.number) {
            return;
          }
          eventCounterRef.current += 1;
          shouldChime = true;
          nextCallingQueue = [
            ...nextCallingQueue.filter((q) => q.counter !== counter),
            {
              counter,
              ticket: ticket.number,
              service: serviceShort,
              isNew: true,
              eventId: eventCounterRef.current,
            },
          ];
        });

        if (nextCallingQueue.length > MAX_CALLING_BLOCKS) {
          nextCallingQueue = nextCallingQueue.slice(
            nextCallingQueue.length - MAX_CALLING_BLOCKS
          );
        }

        remoteCallingTicketsRef.current = nextRemoteCallingKeys;

        // Clear any local ticket overrides that Firestore has now caught up with
        let metaChanged = false;
        allTickets.forEach(({ ticket, updatedAtMs }) => {
          const localOverride = syncMetaRef.current.ticketStatus[ticket.id];
          if (
            localOverride &&
            (localOverride.status === ticket.status || updatedAtMs > localOverride.ts)
          ) {
            delete syncMetaRef.current.ticketStatus[ticket.id];
            metaChanged = true;
          }
        });
        if (metaChanged) writeSyncMeta(syncMetaRef.current);

        // Keep counterStates aligned with any newly Calling Firestore ticket
        const nextCounterStates = prev.counterStates.map((c) => {
          const callingMatch = remoteCallingDocs.find(
            ({ ticket }) => (ticket.counter || '03') === c.counter
          );
          if (callingMatch) {
            const localTs = meta.counterTs[c.counter] ?? 0;
            if (callingMatch.updatedAtMs >= localTs) {
              return {
                ...c,
                status: 'calling' as const,
                label: 'Calling...',
                ticket: callingMatch.ticket.number,
              };
            }
          }
          return c;
        });

        // Also track remoteCallingIds to avoid unused variable warnings
        void nextRemoteCallingIds;

        const nextState: BQMSState = {
          ...prev,
          waitingQueue: combinedWaiting,
          callingQueue: nextCallingQueue,
          counterStates: nextCounterStates,
        };
        stateRef.current = nextState;
        setState(nextState);
        if (shouldChime) {
          setLastCallEventTs(Date.now());
          playTwoToneChime();
        }
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'tickets');
        } catch {
          // Non-fatal fallback to local state
        }
      }
    );

    return () => {
      unsubscribeCounters();
      unsubscribeTickets();
    };
  }, [authReady, branchCode]);

  // Fetch authenticated staff data once signed in (history, audit logs, staff roster)
  const uid = firebaseUser?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    getDocs(
      query(
        collection(db, 'history'),
        where('outcome', 'in', ['Completed', 'Transferred', 'No-Show']),
        limit(50)
      )
    )
      .then((snap) => {
        if (snap.empty) return;
        const rows: HistoryRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ticket: String(data.ticket),
            service: String(data.service),
            calledAt: String(data.calledAt),
            waitTime: String(data.waitTime),
            serviceDuration: String(data.serviceDuration),
            outcome: data.outcome as HistoryRecord['outcome'],
            counter: String(data.counter),
            teller: String(data.teller),
          };
        });
        setState((prev) => ({ ...prev, history: rows }));
      })
      .catch(() => {
        // Keep seeded local view if user hasn't registered profile doc yet
      });

    getDocs(
      query(
        collection(db, 'auditLogs'),
        where('branchCode', '==', branchCode),
        limit(30)
      )
    )
      .then((snap) => {
        if (snap.empty) return;
        const logs: AuditLogEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            action: String(data.action),
            highlight: data.highlight ? String(data.highlight) : undefined,
            time: String(data.time),
            actor: String(data.actor),
            branchCode: String(data.branchCode),
          };
        });
        setState((prev) => ({ ...prev, auditLogs: logs }));
      })
      .catch(() => {
        // Keep local logs fallback
      });
  }, [authReady, uid, branchCode]);

  // Sync darkMode class
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle('dark', state.darkMode);
  }, [state.darkMode, hydrated]);

  // Cross-tab BroadcastChannel + localStorage listener
  useEffect(() => {
    const handleEvent = (msg: BQMSBroadcastEvent) => {
      if (!msg || !msg.type) return;
      if (msg.type === 'STATE_SYNC') {
        syncMetaRef.current = readSyncMeta();
        stateRef.current = msg.state;
        setState(msg.state);
      } else if (msg.type === 'CALL_CUSTOMER') {
        setLastCallEventTs(msg.ts);
        playTwoToneChime();
      }
    };

    try {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (event) => handleEvent(event.data as BQMSBroadcastEvent);
    } catch {
      channelRef.current = null;
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === SYNC_META_KEY && event.newValue) {
        syncMetaRef.current = readSyncMeta();
      } else if (event.key === STORAGE_KEY && event.newValue) {
        try {
          const parsed = JSON.parse(event.newValue) as BQMSState;
          stateRef.current = parsed;
          setState(parsed);
        } catch {
          // Ignore malformed payload
        }
      } else if (event.key === EVENT_KEY && event.newValue) {
        try {
          handleEvent(JSON.parse(event.newValue) as BQMSBroadcastEvent);
        } catch {
          // Ignore malformed payload
        }
      }
    };

    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      try {
        channelRef.current?.close();
      } catch {
        // Ignore close error
      }
      channelRef.current = null;
    };
  }, []);

  const updateState = useCallback(
    (updater: (prev: BQMSState) => BQMSState, extraEvent?: BQMSBroadcastEvent) => {
      const next = updater(stateRef.current);
      stateRef.current = next;
      setState(next);
      persistAndBroadcast(next, extraEvent);
    },
    [persistAndBroadcast]
  );

  const toggleDarkMode = useCallback(() => {
    updateState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, [updateState]);

  const setSession = useCallback(
    (session: StaffSession) => {
      updateState((prev) => ({ ...prev, session }));
    },
    [updateState]
  );

  const signInWithGoogleStaff = useCallback(
    async (role: StaffRole, branch: string, branchName: string) => {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const isBootstrappedAdmin =
        user.emailVerified && user.email === 'linthwin123@gmail.com';
      const resolvedRole: StaffRole =
        role === 'admin' && isBootstrappedAdmin ? 'admin' : 'teller';

      const profilePath = `users/${user.uid}`;
      try {
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            email: (user.email || 'staff@umbrabank.mm').slice(0, 120),
            displayName: (user.displayName || 'Umbra Staff').slice(0, 80),
            role: resolvedRole,
            branchCode: branch.slice(0, 16),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, profilePath);
        } catch {
          // Continue with client session if profile rule denies role escalation
        }
      }

      setSession({
        role: isBootstrappedAdmin ? role : resolvedRole,
        name: user.displayName || (role === 'admin' ? 'U Kyaw Zin' : 'Daw Aye Myat'),
        email: user.email || '',
        branchCode: branch,
        branchName,
        scope:
          role === 'admin' ? 'Branch Supervisor · Full RBAC' : 'Counter 03 (Prefix A)',
        counter: '03',
      });
    },
    [setSession]
  );

  const signOutStaff = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out errors
    }
  }, []);

  const seedInitialCloudData = useCallback(async () => {
    if (!auth.currentUser) return;
    const batch = writeBatch(db);
    // Bounded seed (<= 10 docs total)
    INITIAL_BQMS_STATE.branches.slice(0, 3).forEach((b) => {
      batch.set(doc(db, 'branches', sanitizeId(b.code)), {
        code: b.code,
        name: b.name,
        region: b.region,
        activeCounters: b.activeCounters,
        totalCounters: b.totalCounters,
        leadSupervisor: b.leadSupervisor,
        status: b.status,
      });
    });
    INITIAL_BQMS_STATE.counterStates.slice(0, 6).forEach((c) => {
      batch.set(doc(db, 'counters', sanitizeId(`counter-${c.counter}`)), {
        counter: c.counter,
        label: c.label,
        status: c.status,
        ticket: c.ticket,
        prefixLabel: c.prefixLabel || '',
        staffName: c.staffName || '',
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'branches/counters');
    }
  }, []);

  const issueKioskTicket = useCallback(
    (prefix: string): QueueTicket => {
      const current = stateRef.current;
      const svc =
        current.services.find((s) => s.prefix === prefix) ?? current.services[0];
      const nextNum = current.ticketCounters[prefix] ?? 1;
      const formattedNumber = `${prefix}-${String(nextNum).padStart(3, '0')}`;
      const ticketId = sanitizeId(`tk-${Date.now()}-${nextNum}`);
      const issuedAt = formatCurrentTime();

      const newTicket: QueueTicket = {
        id: ticketId,
        number: formattedNumber,
        prefix,
        service: svc.name.slice(0, 80),
        serviceMm: svc.kioskTitleMm.slice(0, 120),
        waitTime: `0${svc.kioskWait.replace(/\D/g, '') || '4'}m 00s`.slice(0, 7),
        status: current.waitingQueue.length === 0 ? 'Next' : 'Waiting',
        issuedAt,
        branchCode: (current.session.branchCode || 'YGN-01').slice(0, 16),
      };

      // Write Waiting ticket to Firestore (matches schema & kiosk create rule)
      setDoc(doc(db, 'tickets', ticketId), {
        number: newTicket.number,
        prefix: newTicket.prefix,
        service: newTicket.service,
        serviceMm: newTicket.serviceMm || '',
        status: newTicket.status,
        branchCode: newTicket.branchCode,
        waitTime: newTicket.waitTime,
        issuedAt: newTicket.issuedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => {
        try {
          handleFirestoreError(err, OperationType.CREATE, `tickets/${ticketId}`);
        } catch {
          // Local state & BroadcastChannel remain synced
        }
      });

      const evt: BQMSBroadcastEvent = {
        type: 'TICKET_ISSUED',
        ticket: newTicket,
        ts: Date.now(),
      };

      updateState((prev) => {
        let nextQueue: QueueTicket[];
        if (svc.isPriority) {
          const nextIdx = prev.waitingQueue.findIndex((t) => t.status === 'Next');
          nextQueue =
            nextIdx >= 0
              ? [
                  prev.waitingQueue[nextIdx],
                  newTicket,
                  ...prev.waitingQueue.filter((_, i) => i !== nextIdx),
                ]
              : [newTicket, ...prev.waitingQueue];
        } else {
          nextQueue = [...prev.waitingQueue, newTicket];
        }

        return {
          ...prev,
          waitingQueue: nextQueue.map((t, i) => ({
            ...t,
            status:
              i === 0
                ? 'Next'
                : t.status === 'Transferred'
                ? 'Transferred'
                : 'Waiting',
          })),
          ticketCounters: {
            ...prev.ticketCounters,
            [prefix]: (prev.ticketCounters[prefix] ?? 1) + 1,
          },
        };
      }, evt);

      return newTicket;
    },
    [updateState]
  );

  const callNextCustomer = useCallback(
    (counter = '03'): QueueTicket | null => {
      const current = stateRef.current;
      if (current.waitingQueue.length === 0) return null;
      const [nextTicket, ...rest] = current.waitingQueue;
      const calledAt = formatCurrentTime();
      const callingTicket: QueueTicket = {
        ...nextTicket,
        status: 'Calling',
        calledAt,
        counter,
      };
      const serviceShort = resolveShortServiceName(
        current.services,
        callingTicket.prefix,
        callingTicket.service
      );
      const evtTs = Date.now();
      eventCounterRef.current += 1;
      const evId = eventCounterRef.current;

      recordLocalTicketStatus(callingTicket.id, 'Calling', evtTs);
      recordLocalCounterUpdate(counter, evtTs);

      if (auth.currentUser) {
        syncTicketToFirestore(callingTicket, 'Calling', { counter, calledAt });

        setDoc(
          doc(db, 'counters', sanitizeId(`counter-${counter}`)),
          {
            counter,
            label: 'Calling...',
            status: 'calling',
            ticket: callingTicket.number,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => undefined);
      }

      const evt: BQMSBroadcastEvent = {
        type: 'CALL_CUSTOMER',
        counter,
        ticket: callingTicket.number,
        service: serviceShort,
        ts: evtTs,
      };

      setLastCallEventTs(evtTs);
      playTwoToneChime();

      updateState((prev) => {
        const filteredCalls = prev.callingQueue.filter((q) => q.counter !== counter);
        const nextCalls = [
          ...filteredCalls,
          {
            counter,
            ticket: callingTicket.number,
            service: serviceShort,
            isNew: true,
            eventId: evId,
          },
        ];
        const trimmedCalls =
          nextCalls.length > MAX_CALLING_BLOCKS
            ? nextCalls.slice(nextCalls.length - MAX_CALLING_BLOCKS)
            : nextCalls;

        const hasCounter = prev.counterStates.some((c) => c.counter === counter);
        const nextCounterStates = hasCounter
          ? prev.counterStates.map((c) =>
              c.counter === counter
                ? { ...c, status: 'calling' as const, label: 'Calling...', ticket: callingTicket.number }
                : c
            )
          : [
              ...prev.counterStates,
              {
                counter,
                label: 'Calling...',
                status: 'calling' as const,
                ticket: callingTicket.number,
              },
            ].sort((a, b) => a.counter.localeCompare(b.counter));

        return {
          ...prev,
          activeTicket: callingTicket,
          waitingQueue: rest.map((t, i) => ({
            ...t,
            status:
              i === 0
                ? 'Next'
                : t.status === 'Transferred'
                ? 'Transferred'
                : 'Waiting',
          })),
          callingQueue: trimmedCalls,
          counterStates: nextCounterStates,
        };
      }, evt);

      return callingTicket;
    },
    [recordLocalCounterUpdate, recordLocalTicketStatus, syncTicketToFirestore, updateState]
  );

  const markInService = useCallback(
    (counter = '03') => {
      const active = stateRef.current.activeTicket;
      if (!active) return;
      const ticketNum = active.number;
      const nowTs = Date.now();

      recordLocalTicketStatus(active.id, 'Serving', nowTs);
      recordLocalCounterUpdate(counter, nowTs);

      if (auth.currentUser) {
        syncTicketToFirestore(active, 'Serving', { counter });
        setDoc(
          doc(db, 'counters', sanitizeId(`counter-${counter}`)),
          {
            counter,
            label: 'Teller',
            status: 'serving',
            ticket: ticketNum,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => undefined);
      }

      const evt: BQMSBroadcastEvent = {
        type: 'IN_SERVICE',
        counter,
        ticket: ticketNum,
        ts: nowTs,
      };

      updateState((prev) => ({
        ...prev,
        activeTicket: prev.activeTicket
          ? { ...prev.activeTicket, status: 'Serving' }
          : null,
        callingQueue: prev.callingQueue.filter((q) => q.counter !== counter),
        counterStates: prev.counterStates.map((c) =>
          c.counter === counter
            ? { ...c, status: 'serving', label: 'Teller', ticket: ticketNum }
            : c
        ),
      }), evt);
    },
    [recordLocalCounterUpdate, recordLocalTicketStatus, syncTicketToFirestore, updateState]
  );

  const completeActiveService = useCallback(
    (durationSeconds: number) => {
      const current = stateRef.current;
      if (!current.activeTicket) return;
      const active = current.activeTicket;
      const counter = active.counter || '03';
      const nowTs = Date.now();
      const recId = sanitizeId(`his-${nowTs}`);
      const record: HistoryRecord = {
        id: recId,
        ticket: active.number,
        service: active.service,
        calledAt: active.calledAt || formatCurrentTime(),
        waitTime: active.waitTime || '03m 00s',
        serviceDuration: formatDuration(durationSeconds),
        outcome: 'Completed',
        counter,
        teller: current.session.name || 'Daw Aye Myat',
      };

      recordLocalTicketStatus(active.id, 'Completed', nowTs);
      recordLocalCounterUpdate(counter, nowTs);

      if (auth.currentUser) {
        setDoc(doc(db, 'history', recId), {
          ticket: record.ticket,
          service: record.service.slice(0, 120),
          calledAt: record.calledAt,
          waitTime: record.waitTime,
          serviceDuration: record.serviceDuration,
          outcome: record.outcome,
          counter: record.counter,
          teller: record.teller.slice(0, 80),
          ownerId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        }).catch(() => undefined);

        syncTicketToFirestore(active, 'Completed', {
          counter,
          serviceDuration: record.serviceDuration,
        });

        setDoc(
          doc(db, 'counters', sanitizeId(`counter-${counter}`)),
          {
            counter,
            label: 'Open',
            status: 'ready',
            ticket: 'READY',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => undefined);
      }

      const evt: BQMSBroadcastEvent = {
        type: 'COMPLETE_SERVICE',
        counter,
        ticket: active.number,
        ts: nowTs,
      };

      updateState((prev) => ({
        ...prev,
        activeTicket: null,
        history: [record, ...prev.history],
        callingQueue: prev.callingQueue.filter((q) => q.counter !== counter),
        counterStates: prev.counterStates.map((c) =>
          c.counter === counter
            ? { ...c, status: 'ready', label: 'Open', ticket: 'READY' }
            : c
        ),
      }), evt);
    },
    [recordLocalCounterUpdate, recordLocalTicketStatus, syncTicketToFirestore, updateState]
  );

  const skipActiveTicket = useCallback(() => {
    const current = stateRef.current;
    if (!current.activeTicket) return;
    const active = current.activeTicket;
    const counter = active.counter || '03';
    const nowTs = Date.now();
    const recId = sanitizeId(`his-${nowTs}`);
    const record: HistoryRecord = {
      id: recId,
      ticket: active.number,
      service: active.service,
      calledAt: active.calledAt || formatCurrentTime(),
      waitTime: active.waitTime || '04m 15s',
      serviceDuration: '—',
      outcome: 'No-Show',
      counter,
      teller: current.session.name || 'Daw Aye Myat',
    };

    recordLocalTicketStatus(active.id, 'No-Show', nowTs);
    recordLocalCounterUpdate(counter, nowTs);

    if (auth.currentUser) {
      setDoc(doc(db, 'history', recId), {
        ticket: record.ticket,
        service: record.service.slice(0, 120),
        calledAt: record.calledAt,
        waitTime: record.waitTime,
        serviceDuration: record.serviceDuration,
        outcome: record.outcome,
        counter: record.counter,
        teller: record.teller.slice(0, 80),
        ownerId: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      }).catch(() => undefined);

      syncTicketToFirestore(active, 'No-Show', { counter });

      setDoc(
        doc(db, 'counters', sanitizeId(`counter-${counter}`)),
        {
          counter,
          label: 'Open',
          status: 'ready',
          ticket: 'READY',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => undefined);
    }

    updateState((prev) => ({
      ...prev,
      activeTicket: null,
      history: [record, ...prev.history],
      callingQueue: prev.callingQueue.filter((q) => q.counter !== counter),
      counterStates: prev.counterStates.map((c) =>
        c.counter === counter
          ? { ...c, status: 'ready', label: 'Open', ticket: 'READY' }
          : c
      ),
    }));
  }, [recordLocalCounterUpdate, recordLocalTicketStatus, syncTicketToFirestore, updateState]);

  const transferActiveTicket = useCallback(
    (targetServiceName: string, targetCounter: string) => {
      const current = stateRef.current;
      if (!current.activeTicket) return;
      const active = current.activeTicket;
      const counter = active.counter || '03';
      const nowTs = Date.now();
      const recId = sanitizeId(`his-${nowTs}`);
      const logId = sanitizeId(`aud-${nowTs}`);
      const transferredId = sanitizeId(`tk-tr-${nowTs}`);
      const record: HistoryRecord = {
        id: recId,
        ticket: active.number,
        service: `${targetServiceName} (To Counter ${targetCounter})`,
        calledAt: active.calledAt || formatCurrentTime(),
        waitTime: active.waitTime || '02m 40s',
        serviceDuration: '01m 30s',
        outcome: 'Transferred',
        counter,
        teller: current.session.name || 'Daw Aye Myat',
      };
      const transferredWaiting: QueueTicket = {
        ...active,
        id: transferredId,
        service: `${targetServiceName} (Transfer)`.slice(0, 80),
        status: 'Transferred',
        waitTime: '00m 15s',
        counter: targetCounter,
      };
      const logEntry: AuditLogEntry = {
        id: logId,
        action: `Transferred ticket ${active.number} to Counter ${targetCounter} (${targetServiceName})`.slice(0, 240),
        time: formatCurrentTime(),
        actor: current.session.name || 'Daw Aye Myat',
        branchCode: active.branchCode,
      };

      recordLocalTicketStatus(active.id, 'Completed', nowTs);
      recordLocalCounterUpdate(counter, nowTs);

      if (auth.currentUser) {
        setDoc(doc(db, 'history', recId), {
          ticket: record.ticket,
          service: record.service.slice(0, 120),
          calledAt: record.calledAt,
          waitTime: record.waitTime,
          serviceDuration: record.serviceDuration,
          outcome: record.outcome,
          counter: record.counter,
          teller: record.teller.slice(0, 80),
          ownerId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        }).catch(() => undefined);

        setDoc(doc(db, 'auditLogs', logId), {
          action: logEntry.action,
          actor: logEntry.actor.slice(0, 80),
          branchCode: logEntry.branchCode.slice(0, 16),
          time: logEntry.time,
          ownerId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        }).catch(() => undefined);

        syncTicketToFirestore(active, 'Completed', { counter });

        setDoc(doc(db, 'tickets', transferredId), {
          number: transferredWaiting.number,
          prefix: transferredWaiting.prefix,
          service: transferredWaiting.service,
          serviceMm: transferredWaiting.serviceMm || '',
          status: 'Transferred',
          branchCode: transferredWaiting.branchCode,
          counter: targetCounter,
          waitTime: transferredWaiting.waitTime,
          issuedAt: transferredWaiting.issuedAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);

        setDoc(
          doc(db, 'counters', sanitizeId(`counter-${counter}`)),
          {
            counter,
            label: 'Open',
            status: 'ready',
            ticket: 'READY',
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ).catch(() => undefined);
      }

      updateState((prev) => ({
        ...prev,
        activeTicket: null,
        history: [record, ...prev.history],
        waitingQueue: [...prev.waitingQueue, transferredWaiting],
        callingQueue: prev.callingQueue.filter((q) => q.counter !== counter),
        counterStates: prev.counterStates.map((c) =>
          c.counter === counter
            ? { ...c, status: 'ready', label: 'Open', ticket: 'READY' }
            : c
        ),
        auditLogs: [logEntry, ...prev.auditLogs],
      }));
    },
    [recordLocalCounterUpdate, recordLocalTicketStatus, syncTicketToFirestore, updateState]
  );

  const addStaffUser = useCallback(
    (user: Omit<StaffUser, 'id'>) => {
      const id = sanitizeId(`usr-${Date.now()}`);
      const newUser: StaffUser = { ...user, id };
      const logId = sanitizeId(`aud-${Date.now()}`);
      const logEntry: AuditLogEntry = {
        id: logId,
        action: `Added staff user ${user.name} (${user.role}) to ${user.branchName}`.slice(0, 240),
        highlight: user.name.slice(0, 80),
        time: formatCurrentTime(),
        actor: state.session.name || 'U Kyaw Zin',
        branchCode: user.branchCode,
      };

      if (auth.currentUser) {
        setDoc(doc(db, 'staffDirectory', id), {
          name: user.name.slice(0, 80),
          role: user.role,
          branchCode: user.branchCode.slice(0, 16),
          branchName: user.branchName.slice(0, 80),
          counter: user.counter.slice(0, 32),
          status: user.status,
        }).catch(() => undefined);
        setDoc(doc(db, 'auditLogs', logId), {
          action: logEntry.action,
          highlight: logEntry.highlight,
          actor: logEntry.actor.slice(0, 80),
          branchCode: logEntry.branchCode.slice(0, 16),
          time: logEntry.time,
          ownerId: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
      }

      updateState((prev) => ({
        ...prev,
        staffUsers: [newUser, ...prev.staffUsers],
        auditLogs: [logEntry, ...prev.auditLogs],
      }));
    },
    [state.session.name, updateState]
  );

  const addServiceCategory = useCallback(
    (
      svc: Omit<
        ServiceCategory,
        'id' | 'waitingBase' | 'servingBase' | 'completedBase' | 'avgWait' | 'slaStatus'
      >
    ) => {
      const id = sanitizeId(`svc-${Date.now()}`);
      const newSvc: ServiceCategory = {
        ...svc,
        id,
        waitingBase: 0,
        servingBase: 0,
        completedBase: 0,
        avgWait: '00m 00s',
        slaStatus: 'Optimal',
      };
      const logId = sanitizeId(`aud-${Date.now()}`);
      const logEntry: AuditLogEntry = {
        id: logId,
        action: `Added service category ${svc.name} (Prefix ${svc.prefix}, SLA ${svc.slaTarget})`.slice(0, 240),
        time: formatCurrentTime(),
        actor: state.session.name || 'U Kyaw Zin',
        branchCode: 'YGN-01',
      };

      if (auth.currentUser) {
        setDoc(doc(db, 'services', id), {
          prefix: svc.prefix.slice(0, 4).toUpperCase(),
          name: svc.name.slice(0, 80),
          kioskTitleEn: svc.kioskTitleEn.slice(0, 60),
          kioskTitleMm: svc.kioskTitleMm.slice(0, 120),
          kioskDescEn: svc.kioskDescEn.slice(0, 120),
          kioskDescMm: svc.kioskDescMm.slice(0, 160),
          kioskWait: svc.kioskWait.slice(0, 20),
          slaTarget: svc.slaTarget.slice(0, 20),
          assignedCounters: svc.assignedCounters.slice(0, 40),
          kioskStatus: svc.kioskStatus,
          isPriority: Boolean(svc.isPriority),
          showOnKiosk: Boolean(svc.showOnKiosk),
        }).catch(() => undefined);
      }

      updateState((prev) => ({
        ...prev,
        services: [...prev.services, newSvc],
        ticketCounters: {
          ...prev.ticketCounters,
          [svc.prefix]: prev.ticketCounters[svc.prefix] ?? 1,
        },
        auditLogs: [logEntry, ...prev.auditLogs],
      }));
    },
    [state.session.name, updateState]
  );

  const updateServiceCategory = useCallback(
    (
      id: string,
      patch: Partial<
        Pick<
          ServiceCategory,
          'name' | 'slaTarget' | 'kioskWait' | 'assignedCounters' | 'kioskStatus' | 'showOnKiosk' | 'isPriority'
        >
      >
    ) => {
      const current = stateRef.current;
      const target = current.services.find((s) => s.id === id);
      if (!target) return;

      const updated: ServiceCategory = {
        ...target,
        ...patch,
      };
      const logId = sanitizeId(`aud-${Date.now()}`);
      const logEntry: AuditLogEntry = {
        id: logId,
        action: `Updated service ${updated.name} (Prefix ${updated.prefix}, SLA ${updated.slaTarget}, ${updated.kioskStatus})`.slice(0, 240),
        time: formatCurrentTime(),
        actor: current.session.name || 'U Kyaw Zin',
        branchCode: current.session.branchCode || 'YGN-01',
      };

      if (auth.currentUser) {
        setDoc(
          doc(db, 'services', sanitizeId(id)),
          {
            prefix: updated.prefix.slice(0, 4).toUpperCase(),
            name: updated.name.slice(0, 80),
            kioskTitleEn: updated.kioskTitleEn.slice(0, 60),
            kioskTitleMm: updated.kioskTitleMm.slice(0, 120),
            kioskDescEn: updated.kioskDescEn.slice(0, 120),
            kioskDescMm: updated.kioskDescMm.slice(0, 160),
            kioskWait: updated.kioskWait.slice(0, 20),
            slaTarget: updated.slaTarget.slice(0, 20),
            assignedCounters: updated.assignedCounters.slice(0, 40),
            kioskStatus: updated.kioskStatus,
            isPriority: Boolean(updated.isPriority),
            showOnKiosk: Boolean(updated.showOnKiosk),
          },
          { merge: true }
        ).catch(() => undefined);
      }

      updateState((prev) => ({
        ...prev,
        services: prev.services.map((s) => (s.id === id ? updated : s)),
        auditLogs: [logEntry, ...prev.auditLogs],
      }));
    },
    [updateState]
  );

  const clearNewFlags = useCallback(() => {
    setState((prev) => {
      if (!prev.callingQueue.some((q) => q.isNew)) return prev;
      const next = {
        ...prev,
        callingQueue: prev.callingQueue.map((q) => ({ ...q, isNew: false })),
      };
      stateRef.current = next;
      return next;
    });
  }, []);

  return (
    <BQMSContext.Provider
      value={{
        state,
        hydrated,
        firebaseUser,
        authReady,
        lastCallEventTs,
        toggleDarkMode,
        setSession,
        signInWithGoogleStaff,
        signOutStaff,
        seedInitialCloudData,
        issueKioskTicket,
        callNextCustomer,
        markInService,
        completeActiveService,
        skipActiveTicket,
        transferActiveTicket,
        addStaffUser,
        addServiceCategory,
        updateServiceCategory,
        clearNewFlags,
      }}
    >
      {children}
    </BQMSContext.Provider>
  );
}

export function useBQMS() {
  const ctx = useContext(BQMSContext);
  if (!ctx) {
    throw new Error('useBQMS must be used within BQMSProvider');
  }
  return ctx;
}
