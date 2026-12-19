'use client';

import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  Moon,
  Plus,
  Sun,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type {
  AlertMode,
  AppData,
  CustomToneMeta,
  GlobalSettings,
  QuietHourWindow,
} from '@/lib/types';
import {
  BUILTIN_TONES,
  deleteCustomToneBlob,
  playAlertTone,
  saveCustomToneBlob,
} from '@/lib/audio';
import { generateId } from '@/lib/storage';

interface SettingsViewProps {
  settings: GlobalSettings;
  customTones: CustomToneMeta[];
  quietActive: boolean;
  appData: AppData;
  onUpdateSettings: (patch: Partial<GlobalSettings>) => void;
  onAddCustomTone: (tone: CustomToneMeta) => void;
  onDeleteCustomTone: (toneId: string) => void;
  onImportData: (data: AppData) => void;
  onResetAllData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  customTones,
  quietActive,
  appData,
  onUpdateSettings,
  onAddCustomTone,
  onDeleteCustomTone,
  onImportData,
  onResetAllData,
}) => {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const [newWindowLabel, setNewWindowLabel] = useState('');
  const [newWindowStart, setNewWindowStart] = useState('14:00');
  const [newWindowEnd, setNewWindowEnd] = useState('16:00');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const showTempMessage = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showTempMessage('المتصفح الحالي لا يدعم إشعارات النظام، وستظهر التنبيهات داخل التطبيق.');
      return;
    }

    if (Notification.permission === 'granted') {
      onUpdateSettings({
        browserNotificationsEnabled: !settings.browserNotificationsEnabled,
      });
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      onUpdateSettings({ browserNotificationsEnabled: true });
      showTempMessage('تم تفعيل إشعارات النظام بنجاح.');
    } else {
      onUpdateSettings({ browserNotificationsEnabled: false });
      showTempMessage('لم يتم منح الإذن لإشعارات النظام، ستستمر التنبيهات الصوتية والشاشية داخل التطبيق.');
    }
  };

  const handleAudioFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const id = generateId('tone');
    try {
      await saveCustomToneBlob(id, file);
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      onAddCustomTone({
        id,
        name: cleanName || 'نغمة مخصصة',
        size: file.size,
        mimeType: file.type || 'audio/mpeg',
        createdAt: Date.now(),
      });
      showTempMessage(`تم حفظ النغمة «${cleanName}» على جهازك للعمل دون إنترنت.`);
    } catch {
      showTempMessage('تعذر حفظ الملف الصوتي على المتصفح.');
    }
  };

  const handleDeleteTone = async (id: string) => {
    await deleteCustomToneBlob(id);
    onDeleteCustomTone(id);
  };

  const handleAddQuietWindow = (e: React.FormEvent) => {
    e.preventDefault();
    const win: QuietHourWindow = {
      id: generateId('quiet'),
      label: newWindowLabel.trim() || 'فترة عدم إزعاج',
      startTime: newWindowStart,
      endTime: newWindowEnd,
      enabled: true,
    };
    onUpdateSettings({ quietWindows: [...settings.quietWindows, win] });
    setNewWindowLabel('');
  };

  const handleToggleWindow = (id: string) => {
    onUpdateSettings({
      quietWindows: settings.quietWindows.map((w) =>
        w.id === id ? { ...w, enabled: !w.enabled } : w
      ),
    });
  };

  const handleDeleteWindow = (id: string) => {
    onUpdateSettings({
      quietWindows: settings.quietWindows.filter((w) => w.id !== id),
    });
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(appData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `نسخة-احتياطية-البوتات-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showTempMessage('تم تنزيل النسخة الاحتياطية لبياناتك بنجاح.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppData;
      if (!Array.isArray(parsed.bots) || !Array.isArray(parsed.tasks)) {
        showTempMessage('ملف النسخة الاحتياطية غير صالح.');
        return;
      }
      onImportData(parsed);
      showTempMessage('تمت استعادة البيانات بنجاح.');
    } catch {
      showTempMessage('تعذر قراءة ملف النسخة الاحتياطية.');
    }
  };

  return (
    <div className="space-y-6">
      {feedbackMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          {feedbackMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Quiet Hours Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                فترات السكون (عدم الإزعاج)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                تتوقف التنبيهات الصوتية والشاشية خلال هذه الفترات مع استمرار تحديث حالة المهام.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ quietHoursEnabled: !settings.quietHoursEnabled })
              }
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.quietHoursEnabled
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Moon className="h-4 w-4" />
              <span>{settings.quietHoursEnabled ? 'مفعّل' : 'معطّل'}</span>
            </button>
          </div>

          {settings.quietHoursEnabled && (
            <p className="mt-3 text-xs font-medium text-slate-600 dark:text-slate-300">
              الحالة الآن:{' '}
              <span
                className={
                  quietActive
                    ? 'font-bold text-amber-600 dark:text-amber-400'
                    : 'font-bold text-emerald-600 dark:text-emerald-400'
                }
              >
                {quietActive ? 'داخل فترة السكون حالياً' : 'خارج فترة السكون — التنبيهات تعمل'}
              </span>
            </p>
          )}

          {/* Existing Windows */}
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {settings.quietWindows.map((win) => (
              <li key={win.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-slate-100">{win.label}</p>
                  <p className="font-mono-num mt-0.5 text-slate-500 dark:text-slate-400">
                    من {win.startTime} إلى {win.endTime}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleWindow(win.id)}
                    className={`min-h-[34px] rounded-lg px-3 font-semibold ${
                      win.enabled
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {win.enabled ? 'نشطة' : 'متوقفة'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteWindow(win.id)}
                    title="حذف الفترة"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Add Quiet Window Form */}
          <form onSubmit={handleAddQuietWindow} className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              إضافة فترة سكون جديدة
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                value={newWindowLabel}
                onChange={(e) => setNewWindowLabel(e.target.value)}
                placeholder="اسم الفترة (مثلاً: وقت العمل)"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">من</span>
                <input
                  type="time"
                  value={newWindowStart}
                  onChange={(e) => setNewWindowStart(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 font-mono-num text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">إلى</span>
                <input
                  type="time"
                  value={newWindowEnd}
                  onChange={(e) => setNewWindowEnd(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 font-mono-num text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  required
                />
              </div>
            </div>
            <button
              type="submit"
              className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>إضافة الفترة</span>
            </button>
          </form>
        </section>

        {/* Device Ringtones & Notification Preferences */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                نغمات التنبيه وإعدادات الصوت
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                اختر نغمة من جهازك لتُحفظ محلياً وتعمل دون إنترنت، واختر الإعداد الافتراضي للبوتات.
              </p>
            </div>

            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={handleAudioFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" />
              <span>إضافة نغمة من الجهاز</span>
            </button>
          </div>

          {/* Built-in & Custom Tones */}
          <div className="mt-4 space-y-2">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              النغمات المتوفرة
            </p>
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {BUILTIN_TONES.map((tone) => (
                <li
                  key={tone.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{tone.name}</p>
                    <p className="text-slate-500 dark:text-slate-400">{tone.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => playAlertTone(tone.id)}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>تجربة</span>
                  </button>
                </li>
              ))}

              {customTones.map((tone) => (
                <li
                  key={tone.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-emerald-700 dark:text-emerald-400">
                      نغمة الجهاز: {tone.name}
                    </p>
                    <p className="font-mono-num text-slate-500 dark:text-slate-400">
                      محفوظة محلياً · {Math.max(1, Math.round(tone.size / 1024))} كيلوبايت
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => playAlertTone(tone.id)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>تجربة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTone(tone.id)}
                      title="حذف النغمة"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Browser System Notifications + Default Alert Mode */}
          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  إشعارات النظام المنبثقة
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  لإظهار التنبيهات في شريط إشعارات الجهاز عند فتح المتصفح.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRequestBrowserNotifications}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                  settings.browserNotificationsEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Bell className="h-3.5 w-3.5" />
                <span>{settings.browserNotificationsEnabled ? 'مفعّلة' : 'تفعيل الإشعارات'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  وسيلة التنبيه الافتراضية
                </label>
                <select
                  value={settings.defaultAlertMode}
                  onChange={(e) =>
                    onUpdateSettings({ defaultAlertMode: e.target.value as AlertMode })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="both">رسالة على الشاشة مع صوت</option>
                  <option value="sound">تنبيه صوتي فقط</option>
                  <option value="screen">رسالة على الشاشة دون صوت</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  المظهر
                </label>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
                  }
                  className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  {settings.theme === 'dark' ? (
                    <>
                      <Sun className="h-4 w-4 text-amber-400" />
                      <span>التبديل إلى الوضع الفاتح</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4 text-slate-700" />
                      <span>التبديل إلى الوضع الداكن</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Offline Backup & Restore */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              النسخ الاحتياطي المحلي (دون إنترنت)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              احفظ نسخة من جميع البوتات والمهام والسحوبات على جهازك أو استعدها في أي وقت.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-4 w-4" />
              <span>حفظ نسخة احتياطية</span>
            </button>

            <input
              ref={backupInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Upload className="h-4 w-4" />
              <span>استعادة نسخة</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-4 w-4" />
                <span>مسح كل البيانات</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData();
                    setConfirmReset(false);
                    showTempMessage('تم مسح جميع البيانات.');
                  }}
                  className="min-h-[40px] rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  تأكيد المسح النهائي
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  إلغاء
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
