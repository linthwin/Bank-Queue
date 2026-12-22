export type StaffRole = 'teller' | 'admin';

export interface Branch {
  code: string;
  name: string;
  region: string;
  activeCounters: number;
  totalCounters: number;
  leadSupervisor: string;
  status: 'Online' | 'Maintenance' | 'Offline';
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: 'Teller' | 'Branch Supervisor' | 'System Admin';
  branchCode: string;
  branchName: string;
  counter: string;
  status: 'Active' | 'On Break' | 'Offline';
}

export interface ServiceCategory {
  id: string;
  prefix: string;
  name: string;
  kioskTitleEn: string;
  kioskTitleMm: string;
  kioskDescEn: string;
  kioskDescMm: string;
  kioskWait: string;
  kioskIcon: 'payments' | 'north_east' | 'credit_card' | 'star' | 'landmark' | 'briefcase';
  isPriority?: boolean;
  slaTarget: string;
  assignedCounters: string;
  kioskStatus: 'Visible' | 'Priority' | 'Hidden';
  waitingBase: number;
  servingBase: number;
  completedBase: number;
  avgWait: string;
  slaStatus: 'Optimal' | 'High Load' | 'Breached';
  showOnKiosk: boolean;
}

export interface QueueTicket {
  id: string;
  number: string;
  prefix: string;
  service: string;
  serviceMm?: string;
  waitTime: string;
  status: 'Next' | 'Waiting' | 'Transferred' | 'Calling' | 'Serving' | 'Completed' | 'No-Show';
  issuedAt: string;
  calledAt?: string;
  serviceDuration?: string;
  note?: string;
  branchCode: string;
  counter?: string;
}

export interface HistoryRecord {
  id: string;
  ticket: string;
  service: string;
  calledAt: string;
  waitTime: string;
  serviceDuration: string;
  outcome: 'Completed' | 'Transferred' | 'No-Show';
  counter: string;
  teller: string;
}

export interface CallingBlock {
  counter: string;
  ticket: string;
  service: string;
  isNew: boolean;
  eventId: number;
}

export interface CounterDisplayState {
  counter: string;
  label: string;
  status: 'serving' | 'calling' | 'ready' | 'break';
  ticket: string;
  prefixLabel?: string;
  staffName?: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  highlight?: string;
  time: string;
  actor: string;
  branchCode: string;
}

export interface StaffSession {
  role: StaffRole;
  name: string;
  email: string;
  branchCode: string;
  branchName: string;
  scope: string;
  counter: string;
}

export interface BQMSState {
  branches: Branch[];
  staffUsers: StaffUser[];
  services: ServiceCategory[];
  waitingQueue: QueueTicket[];
  activeTicket: QueueTicket | null;
  history: HistoryRecord[];
  callingQueue: CallingBlock[];
  counterStates: CounterDisplayState[];
  auditLogs: AuditLogEntry[];
  ticketCounters: Record<string, number>;
  session: StaffSession;
  darkMode: boolean;
}

export type BQMSBroadcastEvent =
  | { type: 'CALL_CUSTOMER'; counter: string; ticket: string; service: string; ts: number }
  | { type: 'IN_SERVICE'; counter: string; ticket: string; ts: number }
  | { type: 'COMPLETE_SERVICE'; counter: string; ticket: string; ts: number }
  | { type: 'TICKET_ISSUED'; ticket: QueueTicket; ts: number }
  | { type: 'STATE_SYNC'; state: BQMSState; ts: number };
