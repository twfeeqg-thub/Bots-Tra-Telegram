'use client';

import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Edit3,
  Globe,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Trash2,
  Volume2,
  Wallet,
} from 'lucide-react';
import type {
  AlertMode,
  Bot,
  BotCredibility,
  BotStatus,
  BotTask,
  CustomToneMeta,
} from '@/lib/types';
import { BUILTIN_TONES, playAlertTone } from '@/lib/audio';
import { formatScheduleLabel, isTaskCompletedForCycle } from '@/lib/storage';

interface BotsViewProps {
  bots: Bot[];
  tasks: BotTask[];
  customTones: CustomToneMeta[];
  now: number;
  focusedBotId: string | null;
  onClearFocusedBot: () => void;
  onOpenAddBot: () => void;
  onEditBot: (bot: Bot) => void;
  onDeleteBot: (botId: string) => void;
  onUpdateBotInline: (botId: string, patch: Partial<Bot>) => void;
  onOpenAddTask: (botId: string) => void;
  onEditTask: (task: BotTask) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleTaskAlert: (taskId: string) => void;
  onOpenAddWithdrawalForBot: (bot: Bot) => void;
}

type BotFilter = 'all' | BotStatus | 'ready';

const CREDIBILITY_LABELS: Record<BotCredibility, { text: string; className: string }> = {
  trusted: { text: 'صادق', className: 'text-emerald-700 dark:text-emerald-400' },
  watching: { text: 'تحت المراقبة', className: 'text-amber-700 dark:text-amber-400' },
  untrusted: { text: 'غير صادق', className: 'text-rose-700 dark:text-rose-400' },
};

const STATUS_LABELS: Record<BotStatus, { text: string; className: string }> = {
  active: { text: 'فعال', className: 'text-emerald-700 dark:text-emerald-400' },
  testing: { text: 'تحت الاختبار', className: 'text-amber-700 dark:text-amber-400' },
  inactive: { text: 'غير فعال', className: 'text-slate-500 dark:text-slate-400' },
};

const ALERT_MODE_LABELS: Record<AlertMode, string> = {
  both: 'رسالة على الشاشة مع صوت',
  sound: 'تنبيه صوتي فقط',
  screen: 'رسالة على الشاشة دون صوت',
};

export const BotsView: React.FC<BotsViewProps> = ({
  bots,
  tasks,
  customTones,
  now,
  focusedBotId,
  onClearFocusedBot,
  onOpenAddBot,
  onEditBot,
  onDeleteBot,
  onUpdateBotInline,
  onOpenAddTask,
  onEditTask,
  onDeleteTask,
  onToggleTaskAlert,
  onOpenAddWithdrawalForBot,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<BotFilter>('all');
  const [editingBalanceBotId, setEditingBalanceBotId] = useState<string | null>(null);
  const [balanceDraft, setBalanceDraft] = useState('');

  const allTones = useMemo(
    () => [
      ...BUILTIN_TONES.map((t) => ({ id: t.id, name: t.name })),
      ...customTones.map((t) => ({ id: t.id, name: `نغمة الجهاز: ${t.name}` })),
    ],
    [customTones]
  );

  const filteredBots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bots.filter((bot) => {
      if (focusedBotId && bot.id !== focusedBotId) return false;
      if (filter === 'ready') {
        if (!(bot.minWithdrawal > 0 && bot.currentBalance >= bot.minWithdrawal)) return false;
      } else if (filter !== 'all' && bot.status !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        bot.name.toLowerCase().includes(q) ||
        bot.wallet.toLowerCase().includes(q) ||
        bot.currency.toLowerCase().includes(q)
      );
    });
  }, [bots, filter, search, focusedBotId]);

  const startBalanceEdit = (bot: Bot) => {
    setEditingBalanceBotId(bot.id);
    setBalanceDraft(String(bot.currentBalance));
  };

  const commitBalanceEdit = (bot: Bot) => {
    const num = Number(balanceDraft);
    if (!Number.isNaN(num) && num >= 0) {
      onUpdateBotInline(bot.id, { currentBalance: num });
    }
    setEditingBalanceBotId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم البوت أو المحفظة أو العملة..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {focusedBotId && (
            <button
              type="button"
              onClick={onClearFocusedBot}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              عرض كل البوتات
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddBot}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة بوت أو منصة</span>
          </button>
        </div>
      </section>

      {/* Filter Tabs */}
      <section className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 w-fit dark:bg-slate-900 dark:border dark:border-slate-800">
        {(
          [
            { key: 'all', label: `الكل (${bots.length})` },
            { key: 'active', label: 'فعالة' },
            { key: 'testing', label: 'تحت الاختبار' },
            { key: 'inactive', label: 'غير فعالة' },
            { key: 'ready', label: 'جاهزة للسحب' },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              onClearFocusedBot();
              setFilter(item.key);
            }}
            className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              filter === item.key && !focusedBotId
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </section>

      {/* Empty State */}
      {filteredBots.length === 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            {bots.length === 0
              ? 'لم تقم بإضافة أي بوت أو منصة بعد.'
              : 'لا توجد بوتات مطابقة للبحث أو التصفية الحالية.'}
          </p>
          {bots.length === 0 && (
            <button
              type="button"
              onClick={onOpenAddBot}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة بوت جديد</span>
            </button>
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filteredBots.map((bot) => {
            const botTasks = tasks.filter((t) => t.botId === bot.id);
            const completedCount = botTasks.filter((t) => isTaskCompletedForCycle(t, now)).length;
            const readyToWithdraw =
              bot.minWithdrawal > 0 && bot.currentBalance >= bot.minWithdrawal;
            const credInfo = CREDIBILITY_LABELS[bot.credibility];
            const statusInfo = STATUS_LABELS[bot.status];

            return (
              <article
                key={bot.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                {/* Top Row: Bot Title + Actions */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                      {bot.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className={`inline-flex items-center gap-1 font-semibold ${credInfo.className}`}>
                        {bot.credibility === 'trusted' ? (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        ) : bot.credibility === 'untrusted' ? (
                          <ShieldAlert className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldQuestion className="h-3.5 w-3.5" />
                        )}
                        {credInfo.text}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className={`font-semibold ${statusInfo.className}`}>{statusInfo.text}</span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                        <Globe className="h-3.5 w-3.5" />
                        {bot.needsVpn ? 'يحتاج تغيير موقع (VPN)' : 'لا يحتاج تغيير موقع'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenAddTask(bot.id)}
                      title="إضافة مهمة لهذا البوت"
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                    >
                      <Plus className="h-4 w-4" />
                      <span>مهمة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditBot(bot)}
                      title="تعديل البوت"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBot(bot.id)}
                      title="حذف البوت"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Wallet, Balance & Withdrawal Conditions */}
                <div className="mt-4 grid grid-cols-1 gap-3 border-y border-slate-100 py-4 text-xs sm:grid-cols-2 dark:border-slate-800">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">المحفظة المختارة:</span>
                    <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                      <Wallet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{bot.wallet || 'غير محددة'}</span>
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500 dark:text-slate-400">
                      الرصيد الحالي / أقل حد للسحب:
                    </span>
                    {editingBalanceBotId === bot.id ? (
                      <div className="mt-1 flex items-center gap-1.5">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={balanceDraft}
                          onChange={(e) => setBalanceDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitBalanceEdit(bot);
                            if (e.key === 'Escape') setEditingBalanceBotId(null);
                          }}
                          className="h-8 w-24 rounded-lg border border-emerald-500 bg-white px-2 font-mono-num text-xs text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => commitBalanceEdit(bot)}
                          className="h-8 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white"
                        >
                          حفظ
                        </button>
                      </div>
                    ) : (
                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startBalanceEdit(bot)}
                          className="font-mono-num font-bold text-slate-900 hover:text-emerald-600 dark:text-slate-100 dark:hover:text-emerald-400"
                          title="اضغط لتحديث الرصيد يدوياً"
                        >
                          {bot.currentBalance} / {bot.minWithdrawal} {bot.currency}
                        </button>
                        {readyToWithdraw && (
                          <button
                            type="button"
                            onClick={() => onOpenAddWithdrawalForBot(bot)}
                            className="font-semibold text-emerald-600 underline hover:text-emerald-700 dark:text-emerald-400"
                          >
                            وصل للحد الأدنى — سحب الآن
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {bot.withdrawalConditions && (
                    <div className="sm:col-span-2">
                      <span className="text-slate-500 dark:text-slate-400">شروط السحب: </span>
                      <span className="text-slate-800 dark:text-slate-200">
                        {bot.withdrawalConditions}
                      </span>
                    </div>
                  )}
                </div>

                {/* Per-Bot Alert Settings */}
                <div className="mt-4 space-y-3 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      تنبيهات هذا البوت
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBotInline(bot.id, { alertsEnabled: !bot.alertsEnabled })
                      }
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                        bot.alertsEnabled
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {bot.alertsEnabled ? (
                        <>
                          <Bell className="h-3.5 w-3.5" />
                          <span>مفعّلة</span>
                        </>
                      ) : (
                        <>
                          <BellOff className="h-3.5 w-3.5" />
                          <span>مغلقة</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                        وسيلة التنبيه
                      </label>
                      <select
                        value={bot.alertMode}
                        onChange={(e) =>
                          onUpdateBotInline(bot.id, { alertMode: e.target.value as AlertMode })
                        }
                        className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        {(Object.keys(ALERT_MODE_LABELS) as AlertMode[]).map((mode) => (
                          <option key={mode} value={mode}>
                            {ALERT_MODE_LABELS[mode]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-500 dark:text-slate-400">
                        نغمة التنبيه
                      </label>
                      <div className="mt-1 flex items-center gap-1.5">
                        <select
                          value={bot.toneId}
                          onChange={(e) =>
                            onUpdateBotInline(bot.id, { toneId: e.target.value })
                          }
                          disabled={bot.alertMode === 'screen'}
                          className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                        >
                          {allTones.map((tone) => (
                            <option key={tone.id} value={tone.id}>
                              {tone.name}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => playAlertTone(bot.toneId)}
                          disabled={bot.alertMode === 'screen'}
                          title="تجربة النغمة"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bot's Tasks Section */}
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      مهام البوت ({botTasks.length}) · منجزة {completedCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAddTask(bot.id)}
                      className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      + إضافة مهمة
                    </button>
                  </div>

                  {botTasks.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      لا توجد مهام مضافة لهذا البوت بعد. اضغط «+ مهمة» لإضافة مهمة وتوقيتها.
                    </p>
                  ) : (
                    <ul className="mt-2.5 divide-y divide-slate-100 dark:divide-slate-800">
                      {botTasks.map((task) => {
                        const completed = isTaskCompletedForCycle(task, now);
                        return (
                          <li
                            key={task.id}
                            className="flex items-center justify-between gap-2 py-2.5 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {task.title}
                              </p>
                              <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                                {formatScheduleLabel(task)} ·{' '}
                                <span
                                  className={
                                    completed
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }
                                >
                                  {completed ? 'منجزة' : 'بانتظار التنفيذ'}
                                </span>
                              </p>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onToggleTaskAlert(task.id)}
                                title={
                                  task.alertsEnabled ? 'إغلاق تنبيه المهمة' : 'تفعيل تنبيه المهمة'
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                              >
                                {task.alertsEnabled ? (
                                  <Bell className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <BellOff className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                title="تعديل المهمة"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTask(task.id)}
                                title="حذف المهمة"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
