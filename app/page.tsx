'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Bell, Bot as BotIcon, LayoutGrid, Wallet } from 'lucide-react';
import type {
  ActiveTab,
  AppAlert,
  AppData,
  Bot,
  BotTask,
  CustomToneMeta,
  DailyMode,
  GlobalSettings,
  TaskCategory,
  Withdrawal,
  WithdrawalStatus,
} from '@/lib/types';
import {
  INITIAL_APP_DATA,
  buildSampleData,
  computeNextDueAt,
  generateId,
  isInQuietHours,
  loadAppData,
  saveAppData,
} from '@/lib/storage';
import { playAlertTone } from '@/lib/audio';
import { PWAInstallButton } from '@/components/PWAInstallButton';
import { OfflineBanner } from '@/components/OfflineBanner';
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';
import { DashboardView } from '@/components/DashboardView';
import { BotsView } from '@/components/BotsView';
import { WithdrawalsView } from '@/components/WithdrawalsView';
import { SettingsView } from '@/components/SettingsView';
import {
  AlertToastStack,
  BotModal,
  TaskModal,
  UnifyTimeModal,
  WithdrawalModal,
} from '@/components/Modals';

const emptySubscribe = () => () => {};

export default function HomePage() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [now, setNow] = useState<number>(() => Date.now());
  const [alerts, setAlerts] = useState<AppAlert[]>([]);
  const [focusedBotId, setFocusedBotId] = useState<string | null>(null);

  // Modal states
  const [botModalOpen, setBotModalOpen] = useState(false);
  const [editingBot, setEditingBot] = useState<Bot | null>(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskModalBotId, setTaskModalBotId] = useState<string | undefined>(undefined);
  const [taskModalCategory, setTaskModalCategory] = useState<TaskCategory | undefined>(undefined);
  const [editingTask, setEditingTask] = useState<BotTask | null>(null);

  const [unifyModalOpen, setUnifyModalOpen] = useState(false);

  const [withdrawalModalOpen, setWithdrawalModalOpen] = useState(false);
  const [withdrawalInitialBot, setWithdrawalInitialBot] = useState<Bot | null>(null);

  const dataRef = useRef<AppData>(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Persist changes to localStorage on client
  useEffect(() => {
    if (!isClient) return;
    saveAppData(data);
  }, [data, isClient]);

  // Sync Tailwind .dark class
  useEffect(() => {
    if (!isClient) return;
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data.settings.theme, isClient]);

  const dispatchNotification = useCallback(
    (
      alertPayload: Omit<AppAlert, 'id' | 'timestamp'>,
      bot?: Bot
    ) => {
      const currentSettings = dataRef.current.settings;
      const quiet = isInQuietHours(
        currentSettings.quietHoursEnabled,
        currentSettings.quietWindows,
        Date.now()
      );
      if (quiet.active) return;

      const mode = bot?.alertMode ?? currentSettings.defaultAlertMode;
      const toneId = bot?.toneId ?? currentSettings.defaultToneId;

      if (mode === 'sound' || mode === 'both') {
        playAlertTone(toneId).catch(() => {});
      }

      if (mode === 'screen' || mode === 'both') {
        const alertObj: AppAlert = {
          ...alertPayload,
          id: generateId('alert'),
          timestamp: Date.now(),
        };
        setAlerts((prev) => [alertObj, ...prev].slice(0, 6));
      }

      if (
        currentSettings.browserNotificationsEnabled &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(alertPayload.title, {
            body: alertPayload.message,
            icon: '/pwa-192x192.png',
            silent: mode === 'screen',
          });
        } catch {
          // Ignore browser notification restrictions
        }
      }
    },
    []
  );

  // 1-second timer tick for live countdowns and due task alerts
  useEffect(() => {
    if (!isClient) return;

    const tick = () => {
      const currentNow = Date.now();
      setNow(currentNow);

      const snapshot = dataRef.current;
      const botsMap = new Map(snapshot.bots.map((b) => [b.id, b]));
      const tasksToMarkFired: string[] = [];

      for (const task of snapshot.tasks) {
        if (task.alertFiredForCycle) continue;
        if (currentNow < task.nextDueAt) continue;

        const bot = botsMap.get(task.botId);
        if (!task.alertsEnabled || (bot && !bot.alertsEnabled)) continue;

        tasksToMarkFired.push(task.id);
        dispatchNotification(
          {
            type: 'task_due',
            title: `حان موعد مهمة: ${task.title}`,
            message: `البوت: ${bot?.name ?? 'غير محدد'} — اضغط «تم تنفيذ المهمة» بعد الانتهاء لبدء دورة جديدة.`,
            botName: bot?.name,
            taskId: task.id,
            botId: bot?.id,
          },
          bot
        );
      }

      if (tasksToMarkFired.length > 0) {
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            tasksToMarkFired.includes(t.id) ? { ...t, alertFiredForCycle: true } : t
          ),
        }));
      }
    };

    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isClient, dispatchNotification]);

  const quietStatus = useMemo(
    () => isInQuietHours(data.settings.quietHoursEnabled, data.settings.quietWindows, now),
    [data.settings.quietHoursEnabled, data.settings.quietWindows, now]
  );

  const dueCount = useMemo(
    () => data.tasks.filter((t) => now >= t.nextDueAt || t.lastCompletedAt === null).length,
    [data.tasks, now]
  );

  /* ----------------------------- Task Handlers ---------------------------- */

  const handleCompleteTask = useCallback((taskId: string) => {
    const currentNow = Date.now();
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId) return task;
        const nextDueAt = computeNextDueAt(
          task.category,
          task.intervalValue,
          task.dailyMode,
          task.dailyTime,
          currentNow,
          true
        );
        return {
          ...task,
          lastCompletedAt: currentNow,
          nextDueAt,
          alertFiredForCycle: false,
        };
      }),
    }));
    setAlerts((prev) => prev.filter((a) => a.taskId !== taskId));
  }, []);

  const handleToggleTaskAlert = useCallback((taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, alertsEnabled: !t.alertsEnabled } : t
      ),
    }));
  }, []);

  const handleSaveTask = useCallback(
    (payload: {
      botId: string;
      title: string;
      category: TaskCategory;
      intervalValue: number;
      dailyMode: DailyMode;
      dailyTime: string;
      alertsEnabled: boolean;
      startAsDue: boolean;
      existingId?: string;
    }) => {
      const currentNow = Date.now();

      if (payload.existingId) {
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => {
            if (t.id !== payload.existingId) return t;
            const nextDueAt = computeNextDueAt(
              payload.category,
              payload.intervalValue,
              payload.dailyMode,
              payload.dailyTime,
              currentNow,
              false
            );
            return {
              ...t,
              botId: payload.botId,
              title: payload.title,
              category: payload.category,
              intervalValue: payload.intervalValue,
              dailyMode: payload.dailyMode,
              dailyTime: payload.dailyTime,
              alertsEnabled: payload.alertsEnabled,
              nextDueAt,
              alertFiredForCycle: false,
            };
          }),
        }));
      } else {
        const nextDueAt = payload.startAsDue
          ? currentNow
          : computeNextDueAt(
              payload.category,
              payload.intervalValue,
              payload.dailyMode,
              payload.dailyTime,
              currentNow,
              false
            );

        const newTask: BotTask = {
          id: generateId('task'),
          botId: payload.botId,
          title: payload.title,
          category: payload.category,
          intervalValue: payload.intervalValue,
          dailyMode: payload.dailyMode,
          dailyTime: payload.dailyTime,
          alertsEnabled: payload.alertsEnabled,
          lastCompletedAt: payload.startAsDue ? null : currentNow,
          nextDueAt,
          alertFiredForCycle: false,
          createdAt: currentNow,
        };
        setData((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
      }
    },
    []
  );

  const handleDeleteTask = useCallback((taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }, []);

  const handleUnifyTime = useCallback(
    (payload: {
      botIds: string[];
      title: string;
      category: TaskCategory;
      intervalValue: number;
      dailyMode: DailyMode;
      dailyTime: string;
    }) => {
      const currentNow = Date.now();
      const nextDueAt = computeNextDueAt(
        payload.category,
        payload.intervalValue,
        payload.dailyMode,
        payload.dailyTime,
        currentNow,
        false
      );

      setData((prev) => {
        const updatedTasks = [...prev.tasks];

        for (const botId of payload.botIds) {
          const existingIdx = updatedTasks.findIndex(
            (t) =>
              t.botId === botId &&
              t.title.trim().toLowerCase() === payload.title.trim().toLowerCase()
          );

          if (existingIdx >= 0) {
            updatedTasks[existingIdx] = {
              ...updatedTasks[existingIdx],
              category: payload.category,
              intervalValue: payload.intervalValue,
              dailyMode: payload.dailyMode,
              dailyTime: payload.dailyTime,
              nextDueAt,
              alertFiredForCycle: false,
            };
          } else {
            updatedTasks.unshift({
              id: generateId('task'),
              botId,
              title: payload.title,
              category: payload.category,
              intervalValue: payload.intervalValue,
              dailyMode: payload.dailyMode,
              dailyTime: payload.dailyTime,
              alertsEnabled: true,
              lastCompletedAt: currentNow,
              nextDueAt,
              alertFiredForCycle: false,
              createdAt: currentNow,
            });
          }
        }

        return { ...prev, tasks: updatedTasks };
      });
    },
    []
  );

  /* ------------------------------ Bot Handlers ---------------------------- */

  const handleSaveBot = useCallback(
    (
      payload: Omit<Bot, 'id' | 'createdAt' | 'minAlertNotified'>,
      existingId?: string
    ) => {
      const reachedMin =
        payload.minWithdrawal > 0 && payload.currentBalance >= payload.minWithdrawal;

      if (existingId) {
        const oldBot = dataRef.current.bots.find((b) => b.id === existingId);
        const shouldNotifyMin =
          reachedMin && payload.alertsEnabled && !(oldBot?.minAlertNotified ?? false);

        const updatedBot: Bot = {
          ...(oldBot ?? { id: existingId, createdAt: Date.now() }),
          ...payload,
          id: existingId,
          minAlertNotified: reachedMin,
        };

        setData((prev) => ({
          ...prev,
          bots: prev.bots.map((b) => (b.id === existingId ? updatedBot : b)),
        }));

        if (shouldNotifyMin) {
          dispatchNotification(
            {
              type: 'min_withdrawal',
              title: `توفّر الحد الأدنى للسحب: ${updatedBot.name}`,
              message: `وصل رصيدك إلى ${updatedBot.currentBalance} ${updatedBot.currency} (الحد المطلوب: ${updatedBot.minWithdrawal}).`,
              botId: updatedBot.id,
              botName: updatedBot.name,
            },
            updatedBot
          );
        }
      } else {
        const newBot: Bot = {
          ...payload,
          id: generateId('bot'),
          createdAt: Date.now(),
          minAlertNotified: reachedMin,
        };
        setData((prev) => ({ ...prev, bots: [newBot, ...prev.bots] }));

        if (reachedMin && newBot.alertsEnabled) {
          dispatchNotification(
            {
              type: 'min_withdrawal',
              title: `جاهز للسحب: ${newBot.name}`,
              message: `الرصيد المسجل (${newBot.currentBalance} ${newBot.currency}) بلغ الحد الأدنى للسحب.`,
              botId: newBot.id,
              botName: newBot.name,
            },
            newBot
          );
        }
      }
    },
    [dispatchNotification]
  );

  const handleUpdateBotInline = useCallback(
    (botId: string, patch: Partial<Bot>) => {
      const existing = dataRef.current.bots.find((b) => b.id === botId);
      if (!existing) return;

      const merged: Bot = { ...existing, ...patch };
      const reachedMin =
        merged.minWithdrawal > 0 && merged.currentBalance >= merged.minWithdrawal;
      const shouldNotifyMin =
        reachedMin && merged.alertsEnabled && !existing.minAlertNotified;
      merged.minAlertNotified = reachedMin;

      setData((prev) => ({
        ...prev,
        bots: prev.bots.map((b) => (b.id === botId ? merged : b)),
      }));

      if (shouldNotifyMin) {
        dispatchNotification(
          {
            type: 'min_withdrawal',
            title: `توفّر الحد الأدنى للسحب: ${merged.name}`,
            message: `بلغ رصيدك ${merged.currentBalance} ${merged.currency} وهو جاهز للسحب.`,
            botId: merged.id,
            botName: merged.name,
          },
          merged
        );
      }
    },
    [dispatchNotification]
  );

  const handleDeleteBot = useCallback((botId: string) => {
    setData((prev) => ({
      ...prev,
      bots: prev.bots.filter((b) => b.id !== botId),
      tasks: prev.tasks.filter((t) => t.botId !== botId),
    }));
  }, []);

  /* -------------------------- Withdrawal Handlers ------------------------- */

  const handleSaveWithdrawal = useCallback(
    (payload: {
      botId: string;
      botNameSnapshot: string;
      wallet: string;
      amount: number;
      currency: string;
      date: string;
      status: WithdrawalStatus;
      notes: string;
    }) => {
      const currentNow = Date.now();
      const newWd: Withdrawal = {
        ...payload,
        id: generateId('wd'),
        receivedAt: payload.status === 'received' ? currentNow : null,
        createdAt: currentNow,
      };

      setData((prev) => ({
        ...prev,
        withdrawals: [newWd, ...prev.withdrawals],
      }));

      if (payload.status === 'received') {
        const bot = dataRef.current.bots.find((b) => b.id === payload.botId);
        dispatchNotification(
          {
            type: 'withdrawal_received',
            title: `تم استلام تحويل بنجاح (${payload.amount} ${payload.currency})`,
            message: `من ${payload.botNameSnapshot} إلى ${payload.wallet}.`,
            botId: payload.botId,
            botName: payload.botNameSnapshot,
          },
          bot
        );
      }
    },
    [dispatchNotification]
  );

  const handleMarkWithdrawalReceived = useCallback(
    (withdrawalId: string) => {
      const target = dataRef.current.withdrawals.find((w) => w.id === withdrawalId);
      if (!target) return;

      setData((prev) => ({
        ...prev,
        withdrawals: prev.withdrawals.map((w) =>
          w.id === withdrawalId
            ? { ...w, status: 'received', receivedAt: Date.now() }
            : w
        ),
      }));

      const bot = dataRef.current.bots.find((b) => b.id === target.botId);
      dispatchNotification(
        {
          type: 'withdrawal_received',
          title: `تنبيه فوري: تم استلام التحويل بنجاح!`,
          message: `مبلغ ${target.amount} ${target.currency} من ${target.botNameSnapshot} إلى ${target.wallet}.`,
          botId: target.botId,
          botName: target.botNameSnapshot,
        },
        bot
      );
    },
    [dispatchNotification]
  );

  const handleToggleWithdrawalStatus = useCallback((withdrawalId: string) => {
    setData((prev) => ({
      ...prev,
      withdrawals: prev.withdrawals.map((w) =>
        w.id === withdrawalId
          ? {
              ...w,
              status: w.status === 'received' ? 'pending' : 'received',
              receivedAt: w.status === 'received' ? null : Date.now(),
            }
          : w
      ),
    }));
  }, []);

  const handleDeleteWithdrawal = useCallback((withdrawalId: string) => {
    setData((prev) => ({
      ...prev,
      withdrawals: prev.withdrawals.filter((w) => w.id !== withdrawalId),
    }));
  }, []);

  /* --------------------------- Settings Handlers -------------------------- */

  const handleUpdateSettings = useCallback((patch: Partial<GlobalSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleAddCustomTone = useCallback((tone: CustomToneMeta) => {
    setData((prev) => ({
      ...prev,
      customTones: [...prev.customTones, tone],
    }));
  }, []);

  const handleDeleteCustomTone = useCallback((toneId: string) => {
    setData((prev) => ({
      ...prev,
      customTones: prev.customTones.filter((t) => t.id !== toneId),
      bots: prev.bots.map((b) =>
        b.toneId === toneId ? { ...b, toneId: 'builtin:chime' } : b
      ),
      settings:
        prev.settings.defaultToneId === toneId
          ? { ...prev.settings, defaultToneId: 'builtin:chime' }
          : prev.settings,
    }));
  }, []);

  const handleLoadSampleData = useCallback(() => {
    const sample = buildSampleData();
    setData((prev) => ({
      ...prev,
      bots: sample.bots,
      tasks: sample.tasks,
      withdrawals: sample.withdrawals,
    }));
  }, []);

  const navItems: Array<{
    key: ActiveTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: 'dashboard', label: 'لوحة المهام', shortLabel: 'المهام', icon: LayoutGrid },
    { key: 'bots', label: 'البوتات والمنصات', shortLabel: 'البوتات', icon: BotIcon },
    { key: 'withdrawals', label: 'الأرباح والسحوبات', shortLabel: 'السحوبات', icon: Wallet },
    { key: 'settings', label: 'التنبيهات والسكون', shortLabel: 'الإعدادات', icon: Bell },
  ];

  if (!isClient) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
            <span className="text-base font-bold text-slate-900 dark:text-slate-100">
              مراقب البوتات
            </span>
          </div>
        </header>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20 md:pb-10">
      <ServiceWorkerRegister />
      <OfflineBanner />

      <AlertToastStack
        alerts={alerts}
        onDismiss={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
        onCompleteTaskFromAlert={(taskId, alertId) => {
          handleCompleteTask(taskId);
          setAlerts((prev) => prev.filter((a) => a.id !== alertId));
        }}
      />

      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single Text Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            مراقب البوتات
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    if (item.key !== 'bots') setFocusedBotId(null);
                    setActiveTab(item.key);
                  }}
                  className={`relative py-4 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.key === 'dashboard' && dueCount > 0 && (
                    <span className="font-mono-num mr-1.5 text-xs text-rose-600 dark:text-rose-400">
                      ({dueCount})
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute right-0 bottom-0 left-0 h-0.5 bg-emerald-600 dark:bg-emerald-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action (Install PWA) */}
          <div className="flex items-center shrink-0">
            <PWAInstallButton />
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {activeTab === 'dashboard' && (
          <DashboardView
            bots={data.bots}
            tasks={data.tasks}
            now={now}
            quietActive={quietStatus.active}
            quietWindowLabel={
              quietStatus.currentWindow
                ? `${quietStatus.currentWindow.label} (${quietStatus.currentWindow.startTime} - ${quietStatus.currentWindow.endTime})`
                : null
            }
            onCompleteTask={handleCompleteTask}
            onToggleTaskAlert={handleToggleTaskAlert}
            onOpenAddBot={() => {
              setEditingBot(null);
              setBotModalOpen(true);
            }}
            onOpenAddTask={(botId, defaultCategory) => {
              setEditingTask(null);
              setTaskModalBotId(botId);
              setTaskModalCategory(defaultCategory);
              setTaskModalOpen(true);
            }}
            onOpenUnifyTime={() => setUnifyModalOpen(true)}
            onLoadSampleData={handleLoadSampleData}
            onInspectBot={(botId) => {
              setFocusedBotId(botId);
              setActiveTab('bots');
            }}
            onGoToWithdrawals={() => setActiveTab('withdrawals')}
          />
        )}

        {activeTab === 'bots' && (
          <BotsView
            bots={data.bots}
            tasks={data.tasks}
            customTones={data.customTones}
            now={now}
            focusedBotId={focusedBotId}
            onClearFocusedBot={() => setFocusedBotId(null)}
            onOpenAddBot={() => {
              setEditingBot(null);
              setBotModalOpen(true);
            }}
            onEditBot={(bot) => {
              setEditingBot(bot);
              setBotModalOpen(true);
            }}
            onDeleteBot={handleDeleteBot}
            onUpdateBotInline={handleUpdateBotInline}
            onOpenAddTask={(botId) => {
              setEditingTask(null);
              setTaskModalBotId(botId);
              setTaskModalCategory('hours');
              setTaskModalOpen(true);
            }}
            onEditTask={(task) => {
              setEditingTask(task);
              setTaskModalBotId(task.botId);
              setTaskModalCategory(task.category);
              setTaskModalOpen(true);
            }}
            onDeleteTask={handleDeleteTask}
            onToggleTaskAlert={handleToggleTaskAlert}
            onOpenAddWithdrawalForBot={(bot) => {
              setWithdrawalInitialBot(bot);
              setWithdrawalModalOpen(true);
            }}
          />
        )}

        {activeTab === 'withdrawals' && (
          <WithdrawalsView
            bots={data.bots}
            withdrawals={data.withdrawals}
            onOpenAddWithdrawal={(bot) => {
              setWithdrawalInitialBot(bot ?? null);
              setWithdrawalModalOpen(true);
            }}
            onMarkWithdrawalReceived={handleMarkWithdrawalReceived}
            onToggleWithdrawalStatus={handleToggleWithdrawalStatus}
            onDeleteWithdrawal={handleDeleteWithdrawal}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={data.settings}
            customTones={data.customTones}
            quietActive={quietStatus.active}
            appData={data}
            onUpdateSettings={handleUpdateSettings}
            onAddCustomTone={handleAddCustomTone}
            onDeleteCustomTone={handleDeleteCustomTone}
            onImportData={(imported) => setData(imported)}
            onResetAllData={() => setData(INITIAL_APP_DATA)}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone, <= 15% aggregate sticky height) */}
      <nav
        aria-label="التنقل السريع"
        className="fixed bottom-0 right-0 left-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe md:hidden dark:border-slate-800 dark:bg-slate-950/95"
      >
        <div className="grid h-16 grid-cols-4 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (item.key !== 'bots') setFocusedBotId(null);
                  setActiveTab(item.key);
                }}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Conditionally Mounted Modals (fresh state on every open) */}
      {botModalOpen && (
        <BotModal
          key={editingBot?.id ?? 'new-bot'}
          editingBot={editingBot}
          settings={data.settings}
          customTones={data.customTones}
          onClose={() => setBotModalOpen(false)}
          onSave={handleSaveBot}
        />
      )}

      {taskModalOpen && (
        <TaskModal
          key={editingTask?.id ?? `${taskModalBotId ?? 'any'}-${taskModalCategory ?? 'hours'}`}
          bots={data.bots}
          initialBotId={taskModalBotId}
          initialCategory={taskModalCategory}
          editingTask={editingTask}
          onClose={() => setTaskModalOpen(false)}
          onSave={handleSaveTask}
        />
      )}

      {unifyModalOpen && (
        <UnifyTimeModal
          bots={data.bots}
          onClose={() => setUnifyModalOpen(false)}
          onApply={handleUnifyTime}
        />
      )}

      {withdrawalModalOpen && (
        <WithdrawalModal
          key={withdrawalInitialBot?.id ?? 'new-wd'}
          bots={data.bots}
          initialBot={withdrawalInitialBot}
          onClose={() => setWithdrawalModalOpen(false)}
          onSave={handleSaveWithdrawal}
        />
      )}
    </div>
  );
}
