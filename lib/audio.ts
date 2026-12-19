'use client';

const DB_NAME = 'bot_monitor_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'tones';

export const BUILTIN_TONES: Array<{ id: string; name: string; description: string }> = [
  { id: 'builtin:chime', name: 'نغمة هادئة صافية', description: 'رنين خفيف ومريح للأذن' },
  { id: 'builtin:bell', name: 'جرس تنبيه واضح', description: 'رنين واضح ومتوازن للمهام' },
  { id: 'builtin:double', name: 'نغمة تنبيه مزدوجة', description: 'نغمتان متتاليتان للتنبيه العاجل' },
];

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveCustomToneBlob(id: string, blob: Blob): Promise<void> {
  const db = await openAudioDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ id, blob });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getCustomToneBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result ? req.result.blob : null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteCustomToneBlob(id: string): Promise<void> {
  try {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playBuiltinTone(toneId: string): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const triggerNote = (freq: number, startOffset: number, duration: number, type: OscillatorType = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(0.24, now + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  if (toneId === 'builtin:double') {
    triggerNote(880, 0, 0.18, 'triangle');
    triggerNote(1174.66, 0.22, 0.28, 'triangle');
  } else if (toneId === 'builtin:bell') {
    triggerNote(1046.5, 0, 0.35, 'sine');
    triggerNote(1567.98, 0.05, 0.3, 'sine');
  } else {
    // builtin:chime
    triggerNote(659.25, 0, 0.24, 'sine');
    triggerNote(880, 0.14, 0.32, 'sine');
  }
}

export async function playAlertTone(toneId: string): Promise<void> {
  if (!toneId || toneId.startsWith('builtin:')) {
    playBuiltinTone(toneId || 'builtin:chime');
    return;
  }

  try {
    const blob = await getCustomToneBlob(toneId);
    if (!blob) {
      playBuiltinTone('builtin:chime');
      return;
    }
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.volume = 0.9;
    audio.onended = () => URL.revokeObjectURL(url);
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      playBuiltinTone('builtin:chime');
    };
    await audio.play();
  } catch {
    playBuiltinTone('builtin:chime');
  }
}
