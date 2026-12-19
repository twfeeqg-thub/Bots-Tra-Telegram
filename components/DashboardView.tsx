'use client';

import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Layers,
  Moon,
  Plus,
  Search,
  Sparkles,
  Wallet,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { Bot, BotTask, TaskCategory } from '@/lib/types';
import {
  formatClockTime,
  formatCountdown,
  formatScheduleLabel,
  isTaskCompletedForCycle,
} from '@/lib/storage';

interface DashboardViewProps {
  bots: Bot[];
  tasks: BotTask[];
  now: number;
  quietActive: boolean;
  quietWindowLabel: string | null;
  onCompleteTask: (taskId: string) => void;
  onToggleTaskAlert: (taskId: string) => void;
  onOpenAddBot: () => void;
  onOpenAddTask: (botId?: string, defaultCategory?: TaskCategory) => void;
  onOpenUnifyTime: () => void;
  onLoadSampleData: () => void;
  onInspectBot: (botId: string) => void;
  onGoToWithdrawals: () => void;
}

type CardFilter = 'all' | 'remaining' | 'completed';

const CATEGORY_META: Record<
  TaskCategory,
  { title: string; subtitle: string; emptyHint: string }
> = {
  minutes: {
    title: 'مهام الدقائق',
    subtitle: 'المهام السريعة المتكررة كل عدد من الدقائق',
    emptyHint: 'لا توجد مهام دقائق بعد (مثل: كل دقيقة أو كل ١٥ دقيقة).',
  },
  hours: {
    title: 'مهام الساعات',
    subtitle: 'المهام الدورية المتكررة كل ساعة أو عدة ساعات',
    emptyHint: 'لا توجد مهام ساعات بعد (مثل: تدوير الحلقة كل ساعة).',
  },
  daily: {
    title: 'المهام اليومية',
    subtitle: 'المهام اليومية في توقيت محدد أو كل ٢٤ ساعة',
    emptyHint: 'لا توجد مهام يومية بعد (مثل: تجديد الاشتراك اليومي).',
  },
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  bots,
  tasks,
  now,
  quietActive,
  quietWindowLabel,
  onCompleteTask,
  onToggleTaskAlert,
  onOpenAddBot,
  onOpenAddTask,
  onOpenUnifyTime,
  onLoadSampleData,
  onInspectBot,
  onGoToWithdrawals,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [cardFilters, setCardFilters] = useState<Record<TaskCategory, CardFilter>>({
    minutes: 'all',
    hours: 'all',
    daily: 'all',
  });
  const [expandedBotBreakdown, setExpandedBotBreakdown] = useState<Record<TaskCategory, boolean>>({
    minutes: true,
    hours: true,
    daily: true,
  });

  const botMap = useMemo(() => {
    const map = new Map<string, Bot>();
    for (const b of bots) map.set(b.id, b);
    return map;
  }, [bots]);

  const readyToWithdrawBots = useMemo(
    () => bots.filter((b) => b.minWithdrawal > 0 && b.currentBalance >= b.minWithdrawal),
    [bots]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const overallStats = useMemo(() => {
    let completed = 0;
    let remaining = 0;
    for (const t of tasks) {
      if (isTaskCompletedForCycle(t, now)) {
        completed++;
      } else {
        remaining++;
      }
    }
    return { total: tasks.length, completed, remaining };
  }, [tasks, now]);

  const categorizedData = useMemo(() => {
    const categories: TaskCategory[] = ['minutes', 'hours', 'daily'];
    return categories.map((cat) => {
      const catTasks = tasks.filter((t) => {
        if (t.category !== cat) return false;
        if (!normalizedSearch) return true;
        const botName = botMap.get(t.botId)?.name.toLowerCase() ?? '';
        return t.title.toLowerCase().includes(normalizedSearch) || botName.includes(normalizedSearch);
      });

      const completedTasks: BotTask[] = [];
      const remainingTasks: BotTask[] = [];

      for (const t of catTasks) {
        if (isTaskCompletedForCycle(t, now)) {
          completedTasks.push(t);
        } else {
          remainingTasks.push(t);
        }
      }

      // Sort remaining by oldest/earliest due first, completed by soonest due next
      remainingTasks.sort((a, b) => a.nextDueAt - b.nextDueAt);
      completedTasks.sort((a, b) => a.nextDueAt - b.nextDueAt);

      const completedBotNames = Array.from(
        new Set(completedTasks.map((t) => botMap.get(t.botId)?.name).filter(Boolean) as string[])
      );
      const remainingBotNames = Array.from(
        new Set(remainingTasks.map((t) => botMap.get(t.botId)?.name).filter(Boolean) as string[])
      );

      const activeFilter = cardFilters[cat];
      const visibleTasks =
        activeFilter === 'remaining'
          ? remainingTasks
          : activeFilter === 'completed'
            ? completedTasks
            : [...remainingTasks, ...completedTasks];

      const total = catTasks.length;
      const doneCount = completedTasks.length;
      const remCount = remainingTasks.length;
      const percent = total > 0 ? Math.round((doneCount / total) * 100) : 0;

      return {
        category: cat,
        meta: CATEGORY_META[cat],
        total,
        doneCount,
        remCount,
        percent,
        completedBotNames,
        remainingBotNames,
        visibleTasks,
      };
    });
  }, [tasks, normalizedSearch, botMap, now, cardFilters]);

  return (
    <div className="space-y-6">
      {/* Top Overview Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">مهام متبقية للتنفيذ</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-rose-600 dark:text-rose-400">
            {overallStats.remaining}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            من أصل {overallStats.total} مهمة مجدولة
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">مهام منجزة حالياً</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {overallStats.completed}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            تنتظر موعد دورتها القادمة
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToWithdrawals}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-right transition-colors hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
        >
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">بوتات جاهزة للسحب</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {readyToWithdrawBots.length}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
            <Wallet className="h-3.5 w-3.5" />
            <span>{readyToWithdrawBots.length > 0 ? 'اضغط لعرض السحوبات' : 'لم يبلغ أي بوت الحد الأدنى'}</span>
          </p>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">وضع التنبيهات</p>
          <p className="mt-1.5 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            {quietActive ? (
              <>
                <Moon className="h-5 w-5 text-amber-500" />
                <span>سكون نشط</span>
              </>
            ) : (
              <>
                <Bell className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <span>التنبيهات مفعّلة</span>
              </>
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
            {quietActive && quietWindowLabel ? quietWindowLabel : 'تصدر التنبيهات عند حلول الوقت'}
          </p>
        </div>
      </section>

      {/* Ready to Withdraw Alert Strip (if any) */}
      {readyToWithdrawBots.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-800/70 dark:bg-emerald-950/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                بوتات بلغت الحد الأدنى للسحب
              </h2>
              <p className="mt-0.5 text-xs text-emerald-800 dark:text-emerald-300">
                {readyToWithdrawBots
                  .map((b) => `${b.name} (${b.currentBalance} ${b.currency})`)
                  .join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToWithdrawals}
            className="min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            متابعة السحب الآن
          </button>
        </section>
      )}

      {/* Workspace Action Bar */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم المهمة أو البوت..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-10 pl-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenUnifyTime}
            disabled={bots.length === 0}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Layers className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>توحيد وقت للبوتات</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenAddTask(undefined, 'hours')}
            disabled={bots.length === 0}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>إضافة مهمة</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddBot}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>إضافة بوت</span>
          </button>
        </div>
      </section>

      {/* First-Time Empty Onboarding */}
      {bots.length === 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900 sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <Clock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-slate-100">
            ابدأ بتسجيل أول بوت ومهامه الدورية
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            أضف البوتات والمنصات التي تتابعها يدوياً، ثم أضف مهام كل بوت عبر زر «+» وحدد أوقاتها
            (بالدقائق أو الساعات أو يومياً). ستظهر جميع مهامك هنا مجمّعة حسب التوقيت مع عداد يبدأ
            من لحظة ضغطك على «تم تنفيذ المهمة».
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenAddBot}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة أول بوت الآن</span>
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>تحميل بيانات تجريبية للمعاينة</span>
            </button>
          </div>
        </section>
      )}

      {/* Main Grouped Task Cards: Minutes / Hours / Daily */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {categorizedData.map((group) => {
          const isExpanded = expandedBotBreakdown[group.category];
          const activeFilter = cardFilters[group.category];

          return (
            <div
              key={group.category}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            >
              {/* Card Header */}
              <div className="border-b border-slate-100 p-5 dark:border-slate-800">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {group.meta.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {group.meta.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenAddTask(undefined, group.category)}
                    disabled={bots.length === 0}
                    title="إضافة مهمة في هذا القسم"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Progress Bar & Counts */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700 dark:text-slate-300">
                      الإجمالي <span className="font-mono-num font-bold">{group.total}</span>
                      {' · '}
                      <span className="text-emerald-600 dark:text-emerald-400">
                        أُنجز <span className="font-mono-num font-bold">{group.doneCount}</span>
                      </span>
                      {' · '}
                      <span className="text-rose-600 dark:text-rose-400">
                        بقي <span className="font-mono-num font-bold">{group.remCount}</span>
                      </span>
                    </span>
                    <span className="font-mono-num font-bold text-slate-700 dark:text-slate-300">
                      {group.percent}%
                    </span>
                  </div>

                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                      style={{ width: `${group.percent}%` }}
                    />
                  </div>
                </div>

                {/* Bot Completion Breakdown (which bots are done vs remaining) */}
                {group.total > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedBotBreakdown((prev) => ({
                          ...prev,
                          [group.category]: !prev[group.category],
                        }))
                      }
                      className="flex w-full items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      <span>حالة البوتات في هذه البطاقة</span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 space-y-1.5 text-xs">
                        <div className="leading-relaxed">
                          <span className="font-semibold text-rose-600 dark:text-rose-400">
                            بوتات بقيت مهامها ({group.remainingBotNames.length}):{' '}
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">
                            {group.remainingBotNames.length > 0
                              ? group.remainingBotNames.join('، ')
                              : 'لا يوجد'}
                          </span>
                        </div>
                        <div className="leading-relaxed">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            بوتات تم إنجازها ({group.completedBotNames.length}):{' '}
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">
                            {group.completedBotNames.length > 0
                              ? group.completedBotNames.join('، ')
                              : 'لا يوجد بعد'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Segmented Filter inside Card */}
                <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  {(
                    [
                      { key: 'all', label: `الكل (${group.total})` },
                      { key: 'remaining', label: `متبقية (${group.remCount})` },
                      { key: 'completed', label: `منجزة (${group.doneCount})` },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setCardFilters((prev) => ({
                          ...prev,
                          [group.category]: item.key,
                        }))
                      }
                      className={`min-h-[34px] rounded-lg px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        activeFilter === item.key
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tasks List */}
              <div className="flex-1 divide-y divide-slate-100 dark:divide-slate-800">
                {group.visibleTasks.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    {group.total === 0
                      ? group.meta.emptyHint
                      : 'لا توجد مهام مطابقة للتصفية الحالية.'}
                  </div>
                ) : (
                  group.visibleTasks.map((task) => {
                    const bot = botMap.get(task.botId);
                    const completed = isTaskCompletedForCycle(task, now);
                    const alertActive = task.alertsEnabled && (bot?.alertsEnabled ?? true);

                    return (
                      <div key={task.id} className="p-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                                {task.title}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                              <button
                                type="button"
                                onClick={() => bot && onInspectBot(bot.id)}
                                className="font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                              >
                                {bot?.name ?? 'بوت محذوف'}
                              </button>
                              <span aria-hidden="true">·</span>
                              <span>{formatScheduleLabel(task)}</span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleTaskAlert(task.id)}
                            title={
                              alertActive
                                ? 'إيقاف تنبيه هذه المهمة'
                                : bot && !bot.alertsEnabled
                                  ? 'تنبيهات البوت مغلقة حالياً'
                                  : 'تفعيل تنبيه هذه المهمة'
                            }
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                              alertActive
                                ? 'border-slate-200 text-emerald-600 hover:bg-emerald-50 dark:border-slate-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40'
                                : 'border-slate-200 text-slate-400 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-500 dark:hover:bg-slate-800'
                            }`}
                          >
                            {alertActive ? (
                              <Bell className="h-4 w-4" />
                            ) : (
                              <BellOff className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        {/* Timer + Complete Action */}
                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="text-xs">
                            {completed ? (
                              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                <span>القادم بعد</span>
                                <span className="font-mono-num font-bold">
                                  {formatCountdown(task.nextDueAt, now)}
                                </span>
                                <span className="text-slate-400 dark:text-slate-500">
                                  ({formatClockTime(task.nextDueAt)})
                                </span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400">
                                <Clock className="h-4 w-4 shrink-0" />
                                <span>
                                  {now >= task.nextDueAt
                                    ? 'مستحقة الآن — بانتظار التنفيذ'
                                    : `تستحق عند ${formatClockTime(task.nextDueAt)}`}
                                </span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onCompleteTask(task.id)}
                            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              completed
                                ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {completed ? 'إعادة حساب من الآن' : 'تم تنفيذ المهمة'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
