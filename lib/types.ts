export type TaskCategory = 'minutes' | 'hours' | 'daily';

export type BotCredibility = 'trusted' | 'watching' | 'untrusted';
export type BotStatus = 'active' | 'testing' | 'inactive';
export type AlertMode = 'sound' | 'screen' | 'both';
export type DailyMode = 'fixed' | 'fromCompletion';

export interface Bot {
  id: string;
  name: string;
  credibility: BotCredibility;
  status: BotStatus;
  needsVpn: boolean;
  withdrawalConditions: string;
  wallet: string;
  minWithdrawal: number;
  currency: string;
  currentBalance: number;
  alertsEnabled: boolean;
  alertMode: AlertMode;
  toneId: string; // 'builtin:chime' | 'builtin:bell' | 'builtin:double' | custom tone id
  minAlertNotified: boolean; // tracks if min-withdrawal alert already fired for current threshold
  notes: string;
  createdAt: number;
}

export interface BotTask {
  id: string;
  botId: string;
  title: string;
  category: TaskCategory;
  intervalValue: number; // minutes for 'minutes', hours for 'hours', 24 for 'daily'
  dailyMode: DailyMode; // 'fixed' time HH:MM or 'fromCompletion' (24h)
  dailyTime: string; // "HH:MM" e.g. "09:00"
  alertsEnabled: boolean;
  lastCompletedAt: number | null;
  nextDueAt: number;
  alertFiredForCycle: boolean;
  createdAt: number;
}

export type WithdrawalStatus = 'pending' | 'received';

export interface Withdrawal {
  id: string;
  botId: string;
  botNameSnapshot: string;
  wallet: string;
  amount: number;
  currency: string;
  date: string; // ISO date-time string or YYYY-MM-DDTHH:mm
  status: WithdrawalStatus;
  receivedAt: number | null;
  notes: string;
  createdAt: number;
}

export interface QuietHourWindow {
  id: string;
  label: string;
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  enabled: boolean;
}

export interface CustomToneMeta {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  createdAt: number;
}

export interface GlobalSettings {
  theme: 'light' | 'dark';
  quietHoursEnabled: boolean;
  quietWindows: QuietHourWindow[];
  defaultAlertMode: AlertMode;
  defaultToneId: string;
  browserNotificationsEnabled: boolean;
}

export interface AppAlert {
  id: string;
  type: 'task_due' | 'min_withdrawal' | 'withdrawal_received';
  title: string;
  message: string;
  botName?: string;
  timestamp: number;
  taskId?: string;
  botId?: string;
}

export interface AppData {
  bots: Bot[];
  tasks: BotTask[];
  withdrawals: Withdrawal[];
  customTones: CustomToneMeta[];
  settings: GlobalSettings;
}

export type ActiveTab = 'dashboard' | 'bots' | 'withdrawals' | 'settings';
