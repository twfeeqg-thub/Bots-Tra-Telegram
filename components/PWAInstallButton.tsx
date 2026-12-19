'use client';

import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" />
        <span>{compact ? 'تثبيت' : 'تثبيت التطبيق'}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
      >
        <Smartphone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        <span>{compact ? 'تثبيت' : 'تثبيت على الجهاز'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تثبيت التطبيق للعمل دون إنترنت
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="إغلاق"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {isIOS ? (
                <>
                  <p>لتثبيت التطبيق على جهاز آيفون أو آيباد:</p>
                  <ol className="list-inside list-decimal space-y-1.5 text-slate-800 dark:text-slate-200">
                    <li>اضغط على زر المشاركة في شريط متصفح سفاري بالأسفل.</li>
                    <li>مرر للأسفل واختر «إضافة إلى الصفحة الرئيسية».</li>
                    <li>اضغط «إضافة» ليظهر التطبيق كبرنامج مستقل.</li>
                  </ol>
                </>
              ) : (
                <>
                  <p>يمكنك تثبيت التطبيق مباشرة من متصفحك ليعمل دون اتصال بالإنترنت:</p>
                  <ol className="list-inside list-decimal space-y-1.5 text-slate-800 dark:text-slate-200">
                    <li>افتح قائمة المتصفح (النقاط الثلاث أعلى الشاشة) أو أيقونة التثبيت في شريط العنوان.</li>
                    <li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li>
                    <li>سيُحفظ التطبيق على جهازك وتبقى بياناتك ونغماتك محفوظة محلياً.</li>
                  </ol>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};
