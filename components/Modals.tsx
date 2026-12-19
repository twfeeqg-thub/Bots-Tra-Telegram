'use client';

import React, { useState } from 'react';
import { Bell, CheckCircle2, X } from 'lucide-react';
import type {
  AlertMode,
  AppAlert,
  Bot,
  BotCredibility,
  BotStatus,
  BotTask,
  CustomToneMeta,
  DailyMode,
  GlobalSettings,
  TaskCategory,
  WithdrawalStatus,
} from '@/lib/types';
import { BUILTIN_TONES } from '@/lib/audio';

/* -------------------------------------------------------------------------- */
/*                                 Bot Modal                                  */
/* -------------------------------------------------------------------------- */

interface BotModalProps {
  editingBot: Bot | null;
  settings: GlobalSettings;
  customTones: CustomToneMeta[];
  onClose: () => void;
  onSave: (
    payload: Omit<Bot, 'id' | 'createdAt' | 'minAlertNotified'>,
    existingId?: string
  ) => void;
}

export const BotModal: React.FC<BotModalProps> = ({
  editingBot,
  settings,
  customTones,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(editingBot?.name ?? '');
  const [credibility, setCredibility] = useState<BotCredibility>(
    editingBot?.credibility ?? 'trusted'
  );
  const [status, setStatus] = useState<BotStatus>(editingBot?.status ?? 'active');
  const [needsVpn, setNeedsVpn] = useState(editingBot?.needsVpn ?? false);
  const [wallet, setWallet] = useState(editingBot?.wallet ?? '');
  const [minWithdrawal, setMinWithdrawal] = useState(
    editingBot ? String(editingBot.minWithdrawal) : '10'
  );
  const [currency, setCurrency] = useState(editingBot?.currency ?? 'USDT');
  const [currentBalance, setCurrentBalance] = useState(
    editingBot ? String(editingBot.currentBalance) : '0'
  );
  const [withdrawalConditions, setWithdrawalConditions] = useState(
    editingBot?.withdrawalConditions ?? ''
  );
  const [alertsEnabled, setAlertsEnabled] = useState(editingBot?.alertsEnabled ?? true);
  const [alertMode, setAlertMode] = useState<AlertMode>(
    editingBot?.alertMode ?? settings.defaultAlertMode
  );
  const [toneId, setToneId] = useState(editingBot?.toneId ?? settings.defaultToneId);
  const [notes, setNotes] = useState(editingBot?.notes ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        name: name.trim(),
        credibility,
        status,
        needsVpn,
        wallet: wallet.trim(),
        minWithdrawal: Math.max(0, Number(minWithdrawal) || 0),
        currency: currency.trim() || 'USDT',
        currentBalance: Math.max(0, Number(currentBalance) || 0),
        withdrawalConditions: withdrawalConditions.trim(),
        alertsEnabled,
        alertMode,
        toneId,
        notes: notes.trim(),
      },
      editingBot?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {editingBot ? 'تعديل بيانات البوت' : 'إضافة بوت أو منصة جديدة'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="إغلاق"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              اسم البوت أو المنصة *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: بوت التعدين اليومي / صنبور كذا"
              required
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                تقييم المصداقية
              </label>
              <select
                value={credibility}
                onChange={(e) => setCredibility(e.target.value as BotCredibility)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="trusted">صادق</option>
                <option value="watching">تحت المراقبة</option>
                <option value="untrusted">غير صادق</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                حالة البوت
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BotStatus)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="active">فعال</option>
                <option value="testing">تحت الاختبار</option>
                <option value="inactive">غير فعال</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                تغيير الموقع (VPN)
              </label>
              <select
                value={needsVpn ? 'yes' : 'no'}
                onChange={(e) => setNeedsVpn(e.target.value === 'yes')}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="no">لا يحتاج</option>
                <option value="yes">يحتاج تغيير موقع</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                المحفظة المختارة لهذا البوت
              </label>
              <input
                type="text"
                value={wallet}
                onChange={(e) => setWallet(e.target.value)}
                placeholder="مثال: محفظة بينانس / محفظة تيليجرام"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                العملة / الوحدة
              </label>
              <input
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="مثال: USDT أو TON"
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                أقل مبلغ للسحب
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={minWithdrawal}
                onChange={(e) => setMinWithdrawal(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                رصيدك الحالي (يدوي)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={currentBalance}
                onChange={(e) => setCurrentBalance(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              شروط السحب في البوت
            </label>
            <textarea
              rows={2}
              value={withdrawalConditions}
              onChange={(e) => setWithdrawalConditions(e.target.value)}
              placeholder="مثال: يتطلب ٥ إحالات أو رسوم شبكة ١ وحدة..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-800/50">
            <label className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={alertsEnabled}
                onChange={(e) => setAlertsEnabled(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>تفعيل تنبيهات البوت</span>
            </label>

            <select
              value={alertMode}
              onChange={(e) => setAlertMode(e.target.value as AlertMode)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="both">رسالة على الشاشة + صوت</option>
              <option value="sound">تنبيه صوتي فقط</option>
              <option value="screen">رسالة على الشاشة دون صوت</option>
            </select>

            <select
              value={toneId}
              onChange={(e) => setToneId(e.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {BUILTIN_TONES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
              {customTones.map((t) => (
                <option key={t.id} value={t.id}>
                  نغمة الجهاز: {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {editingBot ? 'حفظ التعديلات' : 'حفظ البوت'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                                 Task Modal                                 */
/* -------------------------------------------------------------------------- */

interface TaskModalProps {
  bots: Bot[];
  initialBotId?: string;
  initialCategory?: TaskCategory;
  editingTask: BotTask | null;
  onClose: () => void;
  onSave: (payload: {
    botId: string;
    title: string;
    category: TaskCategory;
    intervalValue: number;
    dailyMode: DailyMode;
    dailyTime: string;
    alertsEnabled: boolean;
    startAsDue: boolean;
    existingId?: string;
  }) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  bots,
  initialBotId,
  initialCategory,
  editingTask,
  onClose,
  onSave,
}) => {
  const defaultCat = editingTask?.category ?? initialCategory ?? 'hours';
  const [botId, setBotId] = useState(
    editingTask?.botId ?? initialBotId ?? bots[0]?.id ?? ''
  );
  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [category, setCategory] = useState<TaskCategory>(defaultCat);
  const [intervalValue, setIntervalValue] = useState(
    editingTask
      ? String(editingTask.intervalValue)
      : defaultCat === 'minutes'
        ? '15'
        : '1'
  );
  const [dailyMode, setDailyMode] = useState<DailyMode>(editingTask?.dailyMode ?? 'fixed');
  const [dailyTime, setDailyTime] = useState(editingTask?.dailyTime ?? '09:00');
  const [alertsEnabled, setAlertsEnabled] = useState(editingTask?.alertsEnabled ?? true);
  const [startAsDue, setStartAsDue] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!botId || !title.trim()) return;
    onSave({
      botId,
      title: title.trim(),
      category,
      intervalValue: Math.max(1, Number(intervalValue) || 1),
      dailyMode,
      dailyTime,
      alertsEnabled,
      startAsDue,
      existingId: editingTask?.id,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {editingTask ? 'تعديل المهمة' : 'إضافة مهمة جديدة للبوت'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              البوت المخصص *
            </label>
            <select
              value={botId}
              onChange={(e) => setBotId(e.target.value)}
              required
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {bots.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              اسم المهمة *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تدوير الحلقة / تجديد الاشتراك اليومي"
              required
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              التصنيف الزمني للمهمة
            </label>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  { key: 'minutes', label: 'دقائق' },
                  { key: 'hours', label: 'ساعات' },
                  { key: 'daily', label: 'يومي' },
                ] as const
              ).map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => {
                    setCategory(c.key);
                    if (c.key === 'minutes') setIntervalValue('15');
                    if (c.key === 'hours') setIntervalValue('1');
                  }}
                  className={`min-h-[36px] rounded-lg font-semibold transition-colors ${
                    category === c.key
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {category === 'minutes' && (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                تتكرر كل كم دقيقة؟ (يُحسب من لحظة ضغط «تم تنفيذ المهمة»)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="1440"
                  value={intervalValue}
                  onChange={(e) => setIntervalValue(e.target.value)}
                  className="h-10 w-28 rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                />
                <div className="flex flex-wrap gap-1.5">
                  {[1, 5, 15, 30].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setIntervalValue(String(preset))}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono-num text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      {preset} د
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {category === 'hours' && (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                تتكرر كل كم ساعة؟ (يُحسب من لحظة ضغط «تم تنفيذ المهمة»)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="168"
                  value={intervalValue}
                  onChange={(e) => setIntervalValue(e.target.value)}
                  className="h-10 w-28 rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                />
                <div className="flex flex-wrap gap-1.5">
                  {[1, 2, 4, 8, 12].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setIntervalValue(String(preset))}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono-num text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      {preset} س
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {category === 'daily' && (
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  نظام التوقيت اليومي
                </label>
                <select
                  value={dailyMode}
                  onChange={(e) => setDailyMode(e.target.value as DailyMode)}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="fixed">وقت يومي محدد (تختاره يدوياً)</option>
                  <option value="fromCompletion">كل ٢٤ ساعة من لحظة التنفيذ</option>
                </select>
              </div>

              {dailyMode === 'fixed' && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    وقت التنبيه اليومي
                  </label>
                  <input
                    type="time"
                    value={dailyTime}
                    onChange={(e) => setDailyTime(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    required
                  />
                </div>
              )}
            </div>
          )}

          {!editingTask && (
            <label className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
              <input
                type="checkbox"
                checked={startAsDue}
                onChange={(e) => setStartAsDue(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>اجعلها «مستحقة الآن» فوراً (لم أنفذها بعد)</span>
            </label>
          )}

          <label className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
            <input
              type="checkbox"
              checked={alertsEnabled}
              onChange={(e) => setAlertsEnabled(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
            <span>تفعيل التنبيه لهذه المهمة</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-emerald-600 px-5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {editingTask ? 'حفظ التعديلات' : 'حفظ المهمة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                              Unify Time Modal                              */
/* -------------------------------------------------------------------------- */

interface UnifyTimeModalProps {
  bots: Bot[];
  onClose: () => void;
  onApply: (payload: {
    botIds: string[];
    title: string;
    category: TaskCategory;
    intervalValue: number;
    dailyMode: DailyMode;
    dailyTime: string;
  }) => void;
}

export const UnifyTimeModal: React.FC<UnifyTimeModalProps> = ({
  bots,
  onClose,
  onApply,
}) => {
  const [selectedBotIds, setSelectedBotIds] = useState<string[]>(() => bots.map((b) => b.id));
  const [title, setTitle] = useState('تجديد الاشتراك اليومي');
  const [category, setCategory] = useState<TaskCategory>('daily');
  const [intervalValue, setIntervalValue] = useState('1');
  const [dailyMode, setDailyMode] = useState<DailyMode>('fixed');
  const [dailyTime, setDailyTime] = useState('09:00');

  const toggleBot = (id: string) => {
    setSelectedBotIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBotIds.length === 0 || !title.trim()) return;
    onApply({
      botIds: selectedBotIds,
      title: title.trim(),
      category,
      intervalValue: Math.max(1, Number(intervalValue) || 1),
      dailyMode,
      dailyTime,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              توحيد وقت مهمة للبوتات
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              أضف أو وحّد نفس المهمة ونفس التوقيت على جميع البوتات المختارة دفعة واحدة.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              اسم المهمة الموحدة *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { key: 'minutes', label: 'دقائق' },
                { key: 'hours', label: 'ساعات' },
                { key: 'daily', label: 'يومي' },
              ] as const
            ).map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setCategory(c.key);
                  if (c.key === 'minutes') setIntervalValue('15');
                  if (c.key === 'hours') setIntervalValue('1');
                }}
                className={`min-h-[36px] rounded-lg font-semibold ${
                  category === c.key
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {category !== 'daily' ? (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                {category === 'minutes' ? 'كل كم دقيقة؟' : 'كل كم ساعة؟'}
              </label>
              <input
                type="number"
                min="1"
                value={intervalValue}
                onChange={(e) => setIntervalValue(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                required
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select
                value={dailyMode}
                onChange={(e) => setDailyMode(e.target.value as DailyMode)}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="fixed">توقيت يومي موحد</option>
                <option value="fromCompletion">كل ٢٤ ساعة من الإنجاز</option>
              </select>
              {dailyMode === 'fixed' && (
                <input
                  type="time"
                  value={dailyTime}
                  onChange={(e) => setDailyTime(e.target.value)}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                />
              )}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                اختر البوتات ({selectedBotIds.length} من {bots.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedBotIds(
                    selectedBotIds.length === bots.length ? [] : bots.map((b) => b.id)
                  )
                }
                className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                {selectedBotIds.length === bots.length ? 'إلغاء تحديد الكل' : 'تحديد كل البوتات'}
              </button>
            </div>

            <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2.5 dark:border-slate-800">
              {bots.map((bot) => (
                <label
                  key={bot.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={selectedBotIds.includes(bot.id)}
                    onChange={() => toggleBot(bot.id)}
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span className="font-medium text-slate-900 dark:text-slate-100">{bot.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-200 px-4 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={selectedBotIds.length === 0}
              className="min-h-[42px] rounded-xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              تطبيق التوقيت الموحد
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                              Withdrawal Modal                              */
/* -------------------------------------------------------------------------- */

interface WithdrawalModalProps {
  bots: Bot[];
  initialBot: Bot | null;
  onClose: () => void;
  onSave: (payload: {
    botId: string;
    botNameSnapshot: string;
    wallet: string;
    amount: number;
    currency: string;
    date: string;
    status: WithdrawalStatus;
    notes: string;
  }) => void;
}

function getDefaultLocalDateTime(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export const WithdrawalModal: React.FC<WithdrawalModalProps> = ({
  bots,
  initialBot,
  onClose,
  onSave,
}) => {
  const targetBot = initialBot || bots[0] || null;
  const [botId, setBotId] = useState(targetBot?.id ?? '');
  const [wallet, setWallet] = useState(targetBot?.wallet ?? '');
  const [amount, setAmount] = useState(
    targetBot && targetBot.currentBalance > 0 ? String(targetBot.currentBalance) : ''
  );
  const [currency, setCurrency] = useState(targetBot?.currency ?? 'USDT');
  const [date, setDate] = useState(getDefaultLocalDateTime);
  const [status, setStatus] = useState<WithdrawalStatus>('pending');
  const [notes, setNotes] = useState('');

  const handleBotChange = (nextBotId: string) => {
    setBotId(nextBotId);
    const found = bots.find((b) => b.id === nextBotId);
    if (found) {
      setWallet(found.wallet);
      setCurrency(found.currency);
      if (found.currentBalance > 0) setAmount(String(found.currentBalance));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const bot = bots.find((b) => b.id === botId);
    if (!bot) return;
    const parsedAmount = Number(amount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) return;

    onSave({
      botId: bot.id,
      botNameSnapshot: bot.name,
      wallet: wallet.trim() || bot.wallet || 'غير محددة',
      amount: parsedAmount,
      currency: currency.trim() || bot.currency || 'USDT',
      date: date || new Date().toISOString().slice(0, 16),
      status,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            تسجيل عملية سحب جديدة
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              البوت أو المنصة *
            </label>
            <select
              value={botId}
              onChange={(e) => handleBotChange(e.target.value)}
              required
              className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {bots.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                المبلغ المسحوب *
              </label>
              <input
                type="number"
                step="any"
                min="0.000001"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                العملة
              </label>
              <input
                type="text"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              المحفظة المستلمة
            </label>
            <input
              type="text"
              value={wallet}
              onChange={(e) => setWallet(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                تاريخ ووقت العملية
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono-num text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                حالة السحب
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as WithdrawalStatus)}
                className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="pending">قيد الانتظار</option>
                <option value="received">تم الاستلام بنجاح</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              ملاحظات (اختياري)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: تم إرسال الطلب عبر المحفظة..."
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-slate-200 px-4 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
            >
              حفظ السحب
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*                             Alert Toast Stack                              */
/* -------------------------------------------------------------------------- */

interface AlertToastStackProps {
  alerts: AppAlert[];
  onDismiss: (id: string) => void;
  onCompleteTaskFromAlert: (taskId: string, alertId: string) => void;
}

export const AlertToastStack: React.FC<AlertToastStackProps> = ({
  alerts,
  onDismiss,
  onCompleteTaskFromAlert,
}) => {
  if (alerts.length === 0) return null;

  return (
    <div className="fixed top-16 left-4 right-4 z-50 flex flex-col gap-2 sm:left-4 sm:right-auto sm:w-96">
      {alerts.slice(0, 4).map((alert) => (
        <div
          key={alert.id}
          role="alert"
          className="rounded-2xl border border-emerald-300 bg-white p-4 shadow-xl dark:border-emerald-700 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {alert.type === 'withdrawal_received' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {alert.title}
                </h4>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {alert.message}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDismiss(alert.id)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="إغلاق التنبيه"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {alert.type === 'task_due' && alert.taskId && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => onCompleteTaskFromAlert(alert.taskId!, alert.id)}
                className="min-h-[36px] rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                تم تنفيذ المهمة
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
