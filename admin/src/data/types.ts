export type Mode = 'mock' | 'live' | 'hybrid';

export type Session = { name: string; email: string; role: 'Admin' };
export type SignInResult =
  | { kind: 'ok'; session: Session }
  | { kind: 'error' }
  | { kind: 'not-authorized'; email: string };

export type Stat = { total: number; delta: number; pct: number };
export type Dashboard = { users: Stat; trips: Stat; notifications: Stat; updated: string };

export type AuditEntry = { id: string; when: string; admin: string; action: string; target: string };

export type UserRow = { id: string; name: string; email: string; joined: string; trips: number; status: 'Active' | 'Disabled' };
export type UserList = { total: number; users: UserRow[] };

export type TripRow = { id: string; owner: string; destination: string; dates: string; members: number; created: string };
export type TripList = { total: number; trips: TripRow[] };

export type Audience = 'all' | 'has trip' | 'no trip yet' | 'test devices';
export type AudienceCounts = Record<Audience, number>;
export type PushInput = { audience: Audience; title: string; body: string };
export type PushResult = { id: string; when: string; by: string; sent: number; delivered: number; failed: number; pct: string; title: string; body: string; audience: Audience };

export type ServiceRow = { name: string; rate: number; avgMs: number; calls: number };
export type FailureRow = { time: string; service: string; status: string; durationMs: number };
export type Monitoring = { updated: string; services: ServiceRow[]; fallback: { rate: number; count: number; total: number }; failures: FailureRow[] };

export type NoteType = 'Itinerary ready' | 'Invitation' | 'Budget' | 'Rain alert' | 'Reminder' | 'Broadcast';
export type NoteStatus = 'Sent' | 'Delivered' | 'Failed';
export type NoteRow = {
  id: string; time: string; type: NoteType; recipient: string; message: string; status: NoteStatus; dedupe: string;
  trip?: string; fullMessage?: string; ticket?: string; error?: string; note?: string; sendId?: string;
};
export type HistoryQuery = { type?: NoteType | 'All'; status?: NoteStatus | 'All'; search?: string; sendId?: string };

export type Settings = {
  radius: number; options: string;
  wPto: number; wBudget: number; wInterest: number; wTravel: number;
  buffer: number; ground: string;
  itinLimit: number; claudeDaily: number; claudeMonthly: number;
  windowSuggestions: boolean;
};
export type ChangeLogRow = { id: string; when: string; admin: string; text: string };
export type SettingsState = { saved: Settings; draft?: Partial<Settings>; log: ChangeLogRow[] };

export interface Api {
  signIn(email: string, password: string): Promise<SignInResult>;
  signOut(): Promise<void>;
  getDashboard(): Promise<Dashboard>;
  listAudit(): Promise<AuditEntry[]>;
  listUsers(search: string): Promise<UserList>;
  setUserDisabled(user: UserRow, disabled: boolean, reason: string): Promise<UserRow>;
  listTrips(search: string): Promise<TripList>;
  getAudienceCounts(): Promise<AudienceCounts>;
  sendPush(input: PushInput): Promise<PushResult>;
  getMonitoring(): Promise<Monitoring>;
  listHistory(q: HistoryQuery): Promise<NoteRow[]>;
  getSettings(): Promise<SettingsState>;
  updateSettings(changes: Partial<Settings>): Promise<SettingsState>;
}
