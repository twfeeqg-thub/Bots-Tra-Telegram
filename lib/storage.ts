import type {
  AppData,
  Bot,
  BotTask,
  DailyMode,
  GlobalSettings,
  QuietHourWindow,
  TaskCategory,
} from './types';

const STORAGE_KEY = 'bot_monitor_pwa_data_v1';

export const DEFAULT_SETTINGS: GlobalSettings = {
  theme: 'light',
  quietHoursEnabled: false,
  quietWindows: [
    {
      id: 'default-night',
      label: 'فترة النوم الليلية',
      startTime: '23:00',
      endTime: '07:00',
      enabled: true,
    },
  ],
  defaultAlertMode: 'both',
  defaultToneId: 'builtin:chime',
  browserNotificationsEnabled: false,
};

export const INITIAL_APP_DATA: AppData = {
  bots: [],
  tasks: [],
  withdrawals: [],
  customTones: [],
  settings: DEFAULT_SETTINGS,
};

export function loadAppData(): AppData {
  if (typeof window === 'undefined') return INITIAL_APP_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_APP_DATA;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      bots: Array.isArray(parsed.bots) ? parsed.bots : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
      customTones: Array.isArray(parsed.customTones) ? parsed.customTones : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        quietWindows: Array.isArray(parsed.settings?.quietWindows)
          ? parsed.settings!.quietWindows
          : DEFAULT_SETTINGS.quietWindows,
      },
    };
  } catch {
    return INITIAL_APP_DATA;
  }
}

export function saveAppData(data: AppData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function computeNextDueAt(
  category: TaskCategory,
  intervalValue: number,
  dailyMode: DailyMode,
  dailyTime: string,
  fromTimestamp: number,
  isCompletionAction: boolean
): number {
  if (category === 'minutes') {
    const mins = Math.max(1, intervalValue || 1);
    return fromTimestamp + mins * 60 * 1000;
  }
  if (category === 'hours') {
    const hrs = Math.max(1, intervalValue || 1);
    return fromTimestamp + hrs * 60 * 60 * 1000;
  }

  // daily
  if (dailyMode === 'fromCompletion') {
    return fromTimestamp + 24 * 60 * 60 * 1000;
  }

  const [hhStr, mmStr] = (dailyTime || '09:00').split(':');
  const hh = Math.min(23, Math.max(0, Number(hhStr) || 0));
  const mm = Math.min(59, Math.max(0, Number(mmStr) || 0));

  const target = new Date(fromTimestamp);
  target.setHours(hh, mm, 0, 0);

  if (isCompletionAction || target.getTime() <= fromTimestamp) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

export function isTaskCompletedForCycle(task: BotTask, now: number): boolean {
  return task.lastCompletedAt !== null && now < task.nextDueAt;
}

export function isTaskDueNow(task: BotTask, now: number): boolean {
  return now >= task.nextDueAt;
}

export function isInQuietHours(
  quietHoursEnabled: boolean,
  windows: QuietHourWindow[],
  nowMs: number = Date.now()
): { active: boolean; currentWindow: QuietHourWindow | null } {
  if (!quietHoursEnabled) return { active: false, currentWindow: null };

  const d = new Date(nowMs);
  const currentMins = d.getHours() * 60 + d.getMinutes();

  for (const w of windows) {
    if (!w.enabled) continue;
    const [sh, sm] = w.startTime.split(':').map(Number);
    const [eh, em] = w.endTime.split(':').map(Number);
    if (Number.isNaN(sh) || Number.isNaN(sm) || Number.isNaN(eh) || Number.isNaN(em)) continue;

    const startMins = sh * 60 + sm;
    const endMins = eh * 60 + em;

    if (startMins === endMins) continue;
    if (startMins < endMins) {
      if (currentMins >= startMins && currentMins < endMins) {
        return { active: true, currentWindow: w };
      }
    } else {
      // Overnight window (e.g. 23:00 -> 07:00)
      if (currentMins >= startMins || currentMins < endMins) {
        return { active: true, currentWindow: w };
      }
    }
  }

  return { active: false, currentWindow: null };
}

export function formatCountdown(targetMs: number, nowMs: number): string {
  const diff = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hrs = Math.floor(diff / 3600);
  const mins = Math.floor((diff % 3600) / 60);
  const secs = diff % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatClockTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTimeArabic(dateStrOrMs: string | number): string {
  const d = typeof dateStrOrMs === 'number' ? new Date(dateStrOrMs) : new Date(dateStrOrMs);
  if (Number.isNaN(d.getTime())) return String(dateStrOrMs);
  return d.toLocaleString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatScheduleLabel(task: BotTask): string {
  if (task.category === 'minutes') {
    if (task.intervalValue === 1) return 'كل دقيقة';
    if (task.intervalValue === 2) return 'كل دقيقتين';
    if (task.intervalValue <= 10) return `كل ${task.intervalValue} دقائق`;
    return `كل ${task.intervalValue} دقيقة`;
  }
  if (task.category === 'hours') {
    if (task.intervalValue === 1) return 'كل ساعة';
    if (task.intervalValue === 2) return 'كل ساعتين';
    if (task.intervalValue <= 10) return `كل ${task.intervalValue} ساعات`;
    return `كل ${task.intervalValue} ساعة`;
  }
  if (task.dailyMode === 'fromCompletion') {
    return 'يومي (كل ٢٤ ساعة من التنفيذ)';
  }
  return `يومي الساعة ${task.dailyTime}`;
}

export function buildSampleData(): Pick<AppData, 'bots' | 'tasks' | 'withdrawals'> {
  const now = Date.now();
  const bot1: Bot = {
    id: 'sample_bot_1',
    name: 'بوت التعدين السريع',
    credibility: 'trusted',
    status: 'active',
    needsVpn: false,
    withdrawalConditions: 'الحد الأدنى ١٠ وحدات · بدون شروط إحالة',
    wallet: 'محفظة تيليجرام الرئيسية',
    minWithdrawal: 10,
    currency: 'TON',
    currentBalance: 11.4,
    alertsEnabled: true,
    alertMode: 'both',
    toneId: 'builtin:chime',
    minAlertNotified: false,
    notes: 'الدفع يصل خلال ساعتين عادة',
    createdAt: now - 86400000 * 5,
  };

  const bot2: Bot = {
    id: 'sample_bot_2',
    name: 'صنبور الجواهر اليومي',
    credibility: 'watching',
    status: 'testing',
    needsVpn: true,
    withdrawalConditions: 'الحد الأدنى ٢٥ دولار · التحقق الأسبوعي',
    wallet: 'محفظة بينانس',
    minWithdrawal: 25,
    currency: 'USDT',
    currentBalance: 14.5,
    alertsEnabled: true,
    alertMode: 'sound',
    toneId: 'builtin:bell',
    minAlertNotified: false,
    notes: 'يحتاج تشغيل تغيير الدولة عند المطالبة',
    createdAt: now - 86400000 * 3,
  };

  const bot3: Bot = {
    id: 'sample_bot_3',
    name: 'بوت المهام الدورية',
    credibility: 'trusted',
    status: 'active',
    needsVpn: false,
    withdrawalConditions: 'الحد الأدنى ٥ دولار · سحب فوري',
    wallet: 'محفظة التراست',
    minWithdrawal: 5,
    currency: 'USDT',
    currentBalance: 3.2,
    alertsEnabled: true,
    alertMode: 'both',
    toneId: 'builtin:double',
    minAlertNotified: false,
    notes: '',
    createdAt: now - 86400000 * 2,
  };

  const tasks: BotTask[] = [
    {
      id: 'sample_task_1',
      botId: bot1.id,
      title: 'مطالبة الصنبور السريع',
      category: 'minutes',
      intervalValue: 15,
      dailyMode: 'fixed',
      dailyTime: '09:00',
      alertsEnabled: true,
      lastCompletedAt: now - 16 * 60 * 1000,
      nextDueAt: now - 60 * 1000, // مستحقة الآن
      alertFiredForCycle: false,
      createdAt: now - 86400000,
    },
    {
      id: 'sample_task_2',
      botId: bot3.id,
      title: 'جمع النقاط السريع',
      category: 'minutes',
      intervalValue: 30,
      dailyMode: 'fixed',
      dailyTime: '09:00',
      alertsEnabled: true,
      lastCompletedAt: now - 10 * 60 * 1000,
      nextDueAt: now + 20 * 60 * 1000, // منجزة وتعدّ
      alertFiredForCycle: false,
      createdAt: now - 86400000,
    },
    {
      id: 'sample_task_3',
      botId: bot1.id,
      title: 'تدوير الحلقة',
      category: 'hours',
      intervalValue: 1,
      dailyMode: 'fixed',
      dailyTime: '09:00',
      alertsEnabled: true,
      lastCompletedAt: now - 25 * 60 * 1000,
      nextDueAt: now + 35 * 60 * 1000,
      alertFiredForCycle: false,
      createdAt: now - 86400000,
    },
    {
      id: 'sample_task_4',
      botId: bot2.id,
      title: 'تشغيل جلسة التعدين',
      category: 'hours',
      intervalValue: 4,
      dailyMode: 'fixed',
      dailyTime: '09:00',
      alertsEnabled: true,
      lastCompletedAt: null,
      nextDueAt: now - 5 * 60 * 1000, // مستحقة الآن
      alertFiredForCycle: false,
      createdAt: now - 86400000,
    },
    {
      id: 'sample_task_5',
      botId: bot2.id,
      title: 'تجديد الاشتراك اليومي',
      category: 'daily',
      intervalValue: 24,
      dailyMode: 'fixed',
      dailyTime: '20:00',
      alertsEnabled: true,
      lastCompletedAt: now - 3 * 3600 * 1000,
      nextDueAt: computeNextDueAt('daily', 24, 'fixed', '20:00', now, true),
      alertFiredForCycle: false,
      createdAt: now - 86400000,
    },
    {
      id: 'sample_task_6',
      botId: bot3.id,
      title: 'مكافأة تسجيل الدخول اليومية',
      category: 'daily',
      intervalValue: 24,
      dailyMode: 'fromCompletion',
      dailyTime: '09:00',
      alertsEnabled: true,
      lastCompletedAt: null,
      nextDueAt: now - 1000,
      alertFiredForCycle: false,
      createdAt: now - 86400000,
    },
  ];

  const withdrawals = [
    {
      id: 'sample_wd_1',
      botId: bot1.id,
      botNameSnapshot: bot1.name,
      wallet: bot1.wallet,
      amount: 12.5,
      currency: 'TON',
      date: new Date(now - 86400000 * 2).toISOString().slice(0, 16),
      status: 'received' as const,
      receivedAt: now - 86400000 * 2 + 3600000,
      notes: 'وصل التحويل بنجاح',
      createdAt: now - 86400000 * 2,
    },
    {
      id: 'sample_wd_2',
      botId: bot3.id,
      botNameSnapshot: bot3.name,
      wallet: bot3.wallet,
      amount: 6.0,
      currency: 'USDT',
      date: new Date(now - 3600000 * 4).toISOString().slice(0, 16),
      status: 'pending' as const,
      receivedAt: null,
      notes: 'بانتظار تأكيد المحفظة',
      createdAt: now - 3600000 * 4,
    },
  ];

  return {
    bots: [bot1, bot2, bot3],
    tasks,
    withdrawals,
  };
}
