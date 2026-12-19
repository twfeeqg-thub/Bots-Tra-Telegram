'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { Bot, Withdrawal, WithdrawalStatus } from '@/lib/types';
import { formatDateTimeArabic } from '@/lib/storage';

interface WithdrawalsViewProps {
  bots: Bot[];
  withdrawals: Withdrawal[];
  onOpenAddWithdrawal: (bot?: Bot) => void;
  onMarkWithdrawalReceived: (withdrawalId: string) => void;
  onToggleWithdrawalStatus: (withdrawalId: string) => void;
  onDeleteWithdrawal: (withdrawalId: string) => void;
}

type WithdrawalFilter = 'all' | WithdrawalStatus;

export const WithdrawalsView: React.FC<WithdrawalsViewProps> = ({
  bots,
  withdrawals,
  onOpenAddWithdrawal,
  onMarkWithdrawalReceived,
  onToggleWithdrawalStatus,
  onDeleteWithdrawal,
}) => {
  const [filter, setFilter] = useState<WithdrawalFilter>('all');

  const currencyStats = useMemo(() => {
    const map = new Map<
      string,
      {
        currency: string;
        receivedTotal: number;
        pendingTotal: number;
        receivedCount: number;
        pendingCount: number;
      }
    >();

    for (const w of withdrawals) {
      const cur = (w.currency || 'وحدة').trim();
      const entry = map.get(cur) ?? {
        currency: cur,
        receivedTotal: 0,
        pendingTotal: 0,
        receivedCount: 0,
        pendingCount: 0,
      };
      if (w.status === 'received') {
        entry.receivedTotal += Number(w.amount) || 0;
        entry.receivedCount += 1;
      } else {
        entry.pendingTotal += Number(w.amount) || 0;
        entry.pendingCount += 1;
      }
      map.set(cur, entry);
    }

    return Array.from(map.values());
  }, [withdrawals]);

  const botEarnings = useMemo(() => {
    const map = new Map<
      string,
      { botName: string; currency: string; received: number; pending: number; count: number }
    >();
    for (const w of withdrawals) {
      const key = `${w.botId}__${w.currency}`;
      const existing = map.get(key) ?? {
        botName: w.botNameSnapshot,
        currency: w.currency,
        received: 0,
        pending: 0,
        count: 0,
      };
      if (w.status === 'received') existing.received += Number(w.amount) || 0;
      else existing.pending += Number(w.amount) || 0;
      existing.count += 1;
      map.set(key, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.received - a.received);
  }, [withdrawals]);

  const readyBots = useMemo(
    () => bots.filter((b) => b.minWithdrawal > 0 && b.currentBalance >= b.minWithdrawal),
    [bots]
  );

  const visibleWithdrawals = useMemo(() => {
    const sorted = [...withdrawals].sort((a, b) => b.createdAt - a.createdAt);
    if (filter === 'all') return sorted;
    return sorted.filter((w) => w.status === filter);
  }, [withdrawals, filter]);

  const totalReceivedCount = withdrawals.filter((w) => w.status === 'received').length;
  const totalPendingCount = withdrawals.filter((w) => w.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Top Action & Summary */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            إحصائيات الأرباح المتراكمة وسجل السحوبات
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            يُدار السجل وتحديث الحالة يدوياً، ويصدر تنبيه فوري بمجرد تأكيد استلام أي سحب.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddWithdrawal()}
          disabled={bots.length === 0}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>تسجيل عملية سحب</span>
        </button>
      </section>

      {/* Currency Totals Dashboard */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">إجمالي السحوبات المستلمة</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {totalReceivedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">عملية مكتملة</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500 dark:text-slate-400">سحوبات قيد الانتظار</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-amber-600 dark:text-amber-400">
            {totalPendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">بانتظار تأكيد الوصول</p>
        </div>

        {currencyStats.map((stat) => (
          <div
            key={stat.currency}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                أرباح {stat.currency}
              </p>
              <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="font-mono-num mt-1.5 text-2xl font-bold text-slate-900 dark:text-slate-100">
              {Number(stat.receivedTotal.toFixed(6))} {stat.currency}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              قيد الانتظار:{' '}
              <span className="font-mono-num font-semibold text-amber-600 dark:text-amber-400">
                {Number(stat.pendingTotal.toFixed(6))}
              </span>
            </p>
          </div>
        ))}
      </section>

      {/* Bots Ready for Withdrawal */}
      {readyBots.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/40">
          <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
            بوتات وصلت للحد الأدنى للسحب
          </h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {readyBots.map((bot) => (
              <div
                key={bot.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white p-3 dark:border-emerald-800/60 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                    {bot.name}
                  </p>
                  <p className="font-mono-num text-xs text-emerald-700 dark:text-emerald-400">
                    {bot.currentBalance} {bot.currency} · الحد: {bot.minWithdrawal}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAddWithdrawal(bot)}
                  className="min-h-[36px] rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
                >
                  تسجيل سحب
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Per-Bot Breakdown + Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Withdrawals Table / Cards (2 cols on lg) */}
        <section className="rounded-2xl border border-slate-200 bg-white lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              سجل السحوبات
            </h3>
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  { key: 'all', label: `الكل (${withdrawals.length})` },
                  { key: 'pending', label: `قيد الانتظار (${totalPendingCount})` },
                  { key: 'received', label: `تم الاستلام (${totalReceivedCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter === tab.key
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleWithdrawals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              لا توجد عمليات سحب مسجلة في هذا التصنيف بعد.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleWithdrawals.map((wd) => (
                <div
                  key={wd.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {wd.botNameSnapshot}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {wd.amount} {wd.currency}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Wallet className="h-3.5 w-3.5" />
                        {wd.wallet}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateTimeArabic(wd.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          wd.status === 'received'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {wd.status === 'received' ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>تم الاستلام</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-3.5 w-3.5" />
                            <span>قيد الانتظار</span>
                          </>
                        )}
                      </span>
                    </div>

                    {wd.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{wd.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {wd.status === 'pending' ? (
                      <button
                        type="button"
                        onClick={() => onMarkWithdrawalReceived(wd.id)}
                        className="min-h-[38px] rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
                      >
                        تأكيد الاستلام
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onToggleWithdrawalStatus(wd.id)}
                        className="min-h-[38px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        إعادة لقيد الانتظار
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteWithdrawal(wd.id)}
                      title="حذف السجل"
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Per-Bot Cumulative Earnings */}
        <section className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-4 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              توزيع الأرباح حسب البوت
            </h3>
          </div>
          {botEarnings.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              يظهر هنا ملخص أرباح كل بوت بعد تسجيل السحوبات.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {botEarnings.map((row) => (
                <li
                  key={`${row.botName}_${row.currency}`}
                  className="flex items-center justify-between gap-3 p-4 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-slate-900 dark:text-slate-100">
                      {row.botName}
                    </p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      عدد العمليات: {row.count}
                    </p>
                  </div>
                  <div className="text-left shrink-0">
                    <p className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
                      {Number(row.received.toFixed(6))} {row.currency}
                    </p>
                    {row.pending > 0 && (
                      <p className="font-mono-num text-[11px] text-amber-600 dark:text-amber-400">
                        معلق: {Number(row.pending.toFixed(6))}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
