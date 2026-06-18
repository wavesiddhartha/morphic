import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  RotateCcw, 
  Copy, 
  Link, 
  Sparkles, 
  Flame, 
  Save,
  History
} from 'lucide-react';
import { db } from '../db/database';

// -------------------------------------------------------------
// Upgraded Sound Synthesis Engine using Web Audio API
// -------------------------------------------------------------
class DangerSoundEngine {
  private ctx: AudioContext | null = null;
  public volumeLevel: 'off' | 'low' | 'medium' | 'high' = 'medium';
  public soundProfile: 'butterfly' | 'mechanical' | 'typewriter' = 'mechanical';

  private initCtx() {
    if (!this.ctx) {
      const win = window as unknown as { webkitAudioContext?: typeof AudioContext };
      const AudioContextClass = window.AudioContext || win.webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        console.warn('Failed to resume audio context');
      });
    }
  }

  private getVolumeMultiplier(): number {
    switch (this.volumeLevel) {
      case 'off': return 0;
      case 'low': return 0.015;
      case 'medium': return 0.05;
      case 'high': return 0.12;
    }
  }

  playClick() {
    if (this.volumeLevel === 'off') return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const vol = this.getVolumeMultiplier();
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

      if (this.soundProfile === 'butterfly') {
        // Sleek, high-pitch click
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800 + Math.random() * 200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.02);
        osc.connect(gain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.025);
      } else if (this.soundProfile === 'mechanical') {
        // Double-thud click (press + latch trigger)
        const osc1 = this.ctx.createOscillator();
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(450 + Math.random() * 100, this.ctx.currentTime);
        osc1.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.018);
        osc1.connect(gain);
        osc1.start();
        osc1.stop(this.ctx.currentTime + 0.018);

        // Tiny tactile feedback rebound
        setTimeout(() => {
          if (!this.ctx || this.volumeLevel === 'off') return;
          try {
            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();
            gain2.gain.setValueAtTime(vol * 0.4, this.ctx.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.012);
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(900, this.ctx.currentTime);
            osc2.connect(gain2);
            gain2.connect(this.ctx.destination);
            osc2.start();
            osc2.stop(this.ctx.currentTime + 0.012);
          } catch {
            // ignore audio feedback error
          }
        }, 12);
      } else {
        // Classic mechanical typewriter (hollow resonant click)
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320 + Math.random() * 60, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.035);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(500, this.ctx.currentTime);
        filter.Q.setValueAtTime(1.8, this.ctx.currentTime);

        osc.connect(filter);
        filter.connect(gain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.04);
      }
      gain.connect(this.ctx.destination);
    } catch {
      // ignore audio play error
    }
  }

  playHeartbeat(vol = 0.15) {
    if (this.volumeLevel === 'off') return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(50, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(25, this.ctx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(vol * (this.volumeLevel === 'high' ? 1.5 : this.volumeLevel === 'low' ? 0.4 : 1), this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.15);
    } catch {
      // ignore heartbeat error
    }
  }

  playPurge() {
    if (this.volumeLevel === 'off') return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(360, this.ctx.currentTime);
      osc1.frequency.exponentialRampToValueAtTime(25, this.ctx.currentTime + 0.9);

      osc2.type = 'square';
      osc2.frequency.setValueAtTime(180, this.ctx.currentTime);
      osc2.frequency.exponentialRampToValueAtTime(15, this.ctx.currentTime + 0.9);
      
      gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.9);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc1.start();
      osc2.start();
      osc1.stop(this.ctx.currentTime + 0.9);
      osc2.stop(this.ctx.currentTime + 0.9);
    } catch {
      // ignore purge error
    }
  }

  playVictory() {
    if (this.volumeLevel === 'off') return;
    this.initCtx();
    if (!this.ctx) return;
    try {
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25]; // C E G C E
      notes.forEach((freq, index) => {
        const timeOffset = index * 0.1;
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx!.currentTime + timeOffset);
        
        gain.gain.setValueAtTime(0.06, this.ctx!.currentTime + timeOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx!.currentTime + timeOffset + 0.5);
        
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        
        osc.start(this.ctx!.currentTime + timeOffset);
        osc.stop(this.ctx!.currentTime + timeOffset + 0.5);
      });
    } catch {
      // ignore victory error
    }
  }
}

const audio = new DangerSoundEngine();

interface LogEntry {
  id: string;
  time: string;
  category: 'system' | 'google' | 'msword' | 'webhook' | 'timer';
  text: string;
  isError?: boolean;
}

interface VaultEntry {
  id: number;
  timestamp: number;
  wordCount: number;
  content: string;
  targetSeconds: number;
}

const GLITCH_CHARS = '@#$%&*?%!+_=-~^[]{}';

export const DangerWriter: React.FC = () => {
  // Timer rules
  const [targetSeconds, setTargetSeconds] = useState<number>(9);
  const [goalType, setGoalType] = useState<'none' | 'words' | 'time'>('none');
  const [goalValue, setGoalValue] = useState<number>(100);

  // Sound configs
  const [soundProfile, setSoundProfile] = useState<'butterfly' | 'mechanical' | 'typewriter'>('mechanical');
  const [volumeLevel, setVolumeLevel] = useState<'off' | 'low' | 'medium' | 'high'>('medium');

  // Text and state
  const [text, setText] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(9);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isWiped, setIsWiped] = useState<boolean>(false);
  const [isVictorious, setIsVictorious] = useState<boolean>(false);
  const [timeSurvived, setTimeSurvived] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isPurgingText, setIsPurgingText] = useState<boolean>(false);

  // Sync settings
  const [gdocId, setGdocId] = useState<string>(() => localStorage.getItem('danger_gdoc_id') || '');
  const [msdocId, setMsdocId] = useState<string>(() => localStorage.getItem('danger_msdoc_id') || '');
  const [webhookUrl, setWebhookUrl] = useState<string>(() => localStorage.getItem('danger_webhook_url') || '');
  const [gdocConnected, setGdocConnected] = useState<boolean>(!!gdocId);
  const [msdocConnected, setMsdocConnected] = useState<boolean>(!!msdocId);
  const [webhookConnected, setWebhookConnected] = useState<boolean>(!!webhookUrl);

  const [webhookTestStatus, setWebhookTestStatus] = useState<string>('');
  const [isTestingWebhook, setIsTestingWebhook] = useState<boolean>(false);

  // Derived stats computed directly during render to prevent cascading updates
  const charCount = text.length;
  const trimmedText = text.trim();
  const wordCount = trimmedText === '' ? 0 : trimmedText.split(/\s+/).length;
  const wpm = timeSurvived > 0 ? Math.round((wordCount / timeSurvived) * 60) : 0;

  // Local vault history
  const [vaultDrafts, setVaultDrafts] = useState<VaultEntry[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const consoleEndRef = useRef<HTMLDivElement>(null);

  // Core references
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const survivalTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastTypedRef = useRef<number>(0);
  const textSyncRef = useRef<string>('');
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wordCountRef = useRef<number>(0);
  const timeSurvivedRef = useRef<number>(0);

  // Helper functions
  const addLog = useCallback((category: LogEntry['category'], logText: string, isError = false) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [...prev.slice(-49), { id: `log_${Date.now()}_${Math.random()}`, time, category, text: logText, isError }]);
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  const loadVaultDrafts = useCallback(async () => {
    try {
      const records = await db.records
        .where('category')
        .equals('writing_success')
        .reverse()
        .sortBy('timestamp');
      
      const mapped: VaultEntry[] = records.map(r => {
        let meta = { content: '', targetSeconds: 9 };
        try {
          meta = JSON.parse(r.metadata || '{}');
        } catch {
          console.debug('Failed to parse metadata');
        }
        return {
          id: r.id!,
          timestamp: r.timestamp,
          wordCount: r.value,
          content: meta.content || '',
          targetSeconds: meta.targetSeconds || 9
        };
      });
      setVaultDrafts(mapped);
    } catch (e) {
      console.error('Failed to load drafts:', e);
    }
  }, []);

  const triggerVictory = useCallback(() => {
    setIsActive(false);
    setIsVictorious(true);
    audio.playVictory();
    addLog('system', `🎉 GOAL ACHIEVED! Survived ${timeSurvivedRef.current}s with ${wordCountRef.current} words! Draft is now locked safe.`);
    
    if (timerRef.current) clearInterval(timerRef.current);
    if (survivalTimerRef.current) clearInterval(survivalTimerRef.current);
  }, [addLog]);

  const fireWebhookSync = useCallback(async (content: string, event: 'sync' | 'wipe') => {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timestamp: Date.now(),
          event: event,
          text: content,
          words: content.trim() === '' ? 0 : content.trim().split(/\s+/).length,
          survivalTime: timeSurvivedRef.current,
          idleSeconds: targetSeconds
        })
      });
      addLog('webhook', `Webhook event '${event.toUpperCase()}' sent.`);
    } catch (e) {
      addLog('webhook', `Delivery failed: ${(e as Error).message}`, true);
    }
  }, [webhookUrl, targetSeconds, addLog]);

  const completePurge = useCallback(async (originalText: string) => {
    setText('');
    setIsPurgingText(false);
    setIsWiped(true);
    
    addLog('system', 'Local text slate: DELETED.', true);

    // Wipe Google Docs simulation
    if (gdocConnected && gdocId) {
      addLog('google', `Wiping external Google Doc context (ID: ${gdocId.substring(0, 8)}...)`, true);
      setTimeout(() => addLog('google', 'Remote Google Doc content wiped successfully.', true), 600);
    }

    // Wipe MS Word simulation
    if (msdocConnected && msdocId) {
      addLog('msword', `Wiping external OneDrive Word doc content...`, true);
      setTimeout(() => addLog('msword', 'Remote OneDrive Word document content deleted.', true), 600);
    }

    // Dispatch webhook wipe payload
    if (webhookConnected && webhookUrl) {
      addLog('webhook', `Dispatching wipe payload to webhook...`);
      fireWebhookSync('', 'wipe');
    }

    // Log purge metric in DB
    try {
      const words = originalText.trim() === '' ? 0 : originalText.trim().split(/\s+/).length;
      await db.records.add({
        timestamp: Date.now(),
        category: 'writing_purge',
        name: 'Purged Drafting Attempt',
        value: words,
        metadata: JSON.stringify({
          chars: originalText.length,
          timeSurvived: timeSurvivedRef.current,
          targetLimit: targetSeconds
        })
      });
    } catch (e) {
      console.error(e);
    }
  }, [gdocConnected, gdocId, msdocConnected, msdocId, webhookConnected, webhookUrl, targetSeconds, addLog, fireWebhookSync]);

  const startGlitchPurgeSequence = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (survivalTimerRef.current) clearInterval(survivalTimerRef.current);
    
    setIsActive(false);
    setIsPurgingText(true);
    audio.playPurge();

    addLog('timer', `🚨 Purge countdown hit zero! Starting data corruption sequence...`, true);

    const originalText = textSyncRef.current;
    let cycles = 0;
    const maxCycles = 12;
    
    const glitchInterval = setInterval(() => {
      cycles++;
      if (cycles >= maxCycles) {
        clearInterval(glitchInterval);
        completePurge(originalText);
      } else {
        const corruptionRatio = cycles / maxCycles;
        const corrupted = originalText.split('').map(char => {
          if (char === '\n' || char === ' ') return char;
          if (Math.random() < corruptionRatio) {
            return GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)];
          }
          return char;
        }).join('');
        setText(corrupted);
      }
    }, 70);
  }, [addLog, completePurge]);

  const startSession = useCallback(() => {
    setIsActive(true);
    setIsWiped(false);
    setIsVictorious(false);
    setIsPurgingText(false);
    setTimeSurvived(0);
    setTimeLeft(targetSeconds);
    lastTypedRef.current = Date.now();
    addLog('timer', 'Purge system active. Writing timer engaged.');

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const diff = Date.now() - lastTypedRef.current;
      const remaining = Math.max(0, targetSeconds - (diff / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        startGlitchPurgeSequence();
      }
    }, 100);

    if (survivalTimerRef.current) clearInterval(survivalTimerRef.current);
    survivalTimerRef.current = setInterval(() => {
      setTimeSurvived(prev => prev + 1);
    }, 1000);
  }, [targetSeconds, addLog, startGlitchPurgeSequence]);

  const performSync = useCallback(async () => {
    if (textSyncRef.current.trim() === '' || isWiped || isVictorious || isPurgingText) return;
    setIsSyncing(true);

    if (gdocConnected && gdocId) {
      addLog('google', `Revision synced (${textSyncRef.current.length} chars).`);
    }

    if (msdocConnected && msdocId) {
      addLog('msword', `Saved document state to OneDrive.`);
    }

    if (webhookConnected && webhookUrl) {
      fireWebhookSync(textSyncRef.current, 'sync');
    }

    setTimeout(() => setIsSyncing(false), 450);
  }, [gdocConnected, gdocId, msdocConnected, msdocId, webhookConnected, webhookUrl, isWiped, isVictorious, isPurgingText, addLog, fireWebhookSync]);

  const scheduleSync = useCallback(() => {
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      performSync();
    }, 1500);
  }, [performSync]);

  const handleReset = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (survivalTimerRef.current) clearInterval(survivalTimerRef.current);
    
    setText('');
    setTimeLeft(targetSeconds);
    setIsActive(false);
    setIsWiped(false);
    setIsVictorious(false);
    setIsPurgingText(false);
    setTimeSurvived(0);
    
    addLog('system', 'Workspace reset. Waiting for typing inputs.');
  }, [targetSeconds, addLog]);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (isWiped || isPurgingText) return;
    if (isVictorious) {
      setText(val);
      return;
    }

    audio.playClick();

    if (!isActive && val.length > 0) {
      startSession();
    }

    setText(val);
    lastTypedRef.current = Date.now();
    setTimeLeft(targetSeconds);

    scheduleSync();
  }, [isWiped, isPurgingText, isVictorious, isActive, targetSeconds, startSession, scheduleSync]);

  const testWebhookConnection = useCallback(async () => {
    if (!webhookUrl.trim()) return;
    setIsTestingWebhook(true);
    setWebhookTestStatus('Pinging...');
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'ping', timestamp: Date.now() })
      });
      setWebhookTestStatus('Connected ✅');
      addLog('webhook', 'Webhook ping connection test sent.');
    } catch (e) {
      setWebhookTestStatus('Failed ❌');
      addLog('webhook', `Ping test failed: ${(e as Error).message}`, true);
    } finally {
      setIsTestingWebhook(false);
    }
  }, [webhookUrl, addLog]);

  const handleSaveDraftToVault = useCallback(async () => {
    if (text.trim() === '') return;
    try {
      await db.records.add({
        timestamp: Date.now(),
        category: 'writing_success',
        name: 'Successful Drafting Session',
        value: wordCount,
        metadata: JSON.stringify({
          content: text,
          targetSeconds: targetSeconds
        })
      });
      addLog('system', '💾 Success draft stored permanently in local Morphic Vault.');
      loadVaultDrafts();
      showToast("Draft saved to Vault!", "success");
    } catch (e) {
      addLog('system', `Save failed: ${(e as Error).message}`, true);
    }
  }, [text, wordCount, targetSeconds, addLog, loadVaultDrafts, showToast]);

  const handleDeleteVaultItem = useCallback(async (id: number) => {
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Draft',
      message: 'Are you sure you want to delete this draft from the local vault permanently?',
      onConfirm: async () => {
        try {
          await db.records.delete(id);
          addLog('system', `Deleted draft ID #${id} from local vault.`);
          loadVaultDrafts();
          showToast('Draft deleted from vault.', 'info');
        } catch (e) {
          console.error(e);
        }
      }
    });
  }, [addLog, loadVaultDrafts, showToast]);

  const handleCopyDraft = useCallback((content: string) => {
    navigator.clipboard.writeText(content);
    addLog('system', 'Draft copied to clipboard.');
    showToast("Draft copied to clipboard!", "success");
  }, [addLog, showToast]);

  // useEffect Side Effects
  useEffect(() => {
    lastTypedRef.current = Date.now();
    
    const timer = setTimeout(() => {
      addLog('system', 'Danger Writer Engine v3.0 armed.');
      addLog('system', `purger threshold initialized at ${targetSeconds} seconds.`);
      loadVaultDrafts();
    }, 0);

    return () => {
      clearTimeout(timer);
      if (timerRef.current) clearInterval(timerRef.current);
      if (survivalTimerRef.current) clearInterval(survivalTimerRef.current);
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    textSyncRef.current = text;
  }, [text]);

  useEffect(() => {
    audio.soundProfile = soundProfile;
  }, [soundProfile]);

  useEffect(() => {
    audio.volumeLevel = volumeLevel;
  }, [volumeLevel]);

  // Stable refs for victory checking to prevent dependency loops
  useEffect(() => {
    wordCountRef.current = wordCount;
  }, [wordCount]);

  useEffect(() => {
    timeSurvivedRef.current = timeSurvived;
  }, [timeSurvived]);

  // Check words target victory
  useEffect(() => {
    if (isActive && !isVictorious && goalType === 'words' && wordCount >= goalValue) {
      const timer = setTimeout(() => triggerVictory(), 0);
      return () => clearTimeout(timer);
    }
  }, [wordCount, goalType, goalValue, isActive, isVictorious, triggerVictory]);

  // Check time target victory
  useEffect(() => {
    if (isActive && !isVictorious && goalType === 'time' && timeSurvived >= goalValue) {
      const timer = setTimeout(() => triggerVictory(), 0);
      return () => clearTimeout(timer);
    }
  }, [timeSurvived, goalType, goalValue, isActive, isVictorious, triggerVictory]);

  // Heartbeat sound triggers under 4 seconds
  useEffect(() => {
    if (isActive && !isVictorious && timeLeft < 4 && !isPurgingText) {
      const beatInterval = timeLeft <= 1.5 ? 350 : timeLeft <= 2.5 ? 550 : 800;
      if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);

      heartbeatTimerRef.current = setInterval(() => {
        const beatVol = timeLeft <= 1.5 ? 0.35 : 0.2;
        audio.playHeartbeat(beatVol);
      }, beatInterval);
    } else {
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
    }
    return () => {
      if (heartbeatTimerRef.current) clearInterval(heartbeatTimerRef.current);
    };
  }, [isActive, timeLeft, isVictorious, isPurgingText]);

  // Auto-scroll logs
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Toast auto-dismissal
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const pct = (timeLeft / targetSeconds) * 100;
  const isDangerZone = timeLeft <= 3.5;
  const isWarningZone = timeLeft <= 5.5 && timeLeft > 3.5;
  const shakeClass = isDangerZone && isActive && text.length > 0 ? 'screen-shake' : '';
  const vignetteIntensity = isDangerZone && isActive ? (3.5 - timeLeft) / 3.5 : 0;

  return (
    <div className={`danger-app-layout ${shakeClass}`}>
      {toast && (
        <div className={`custom-toast ${toast.type}`}>
          <span>{toast.message}</span>
          <button className="toast-close-btn" onClick={() => setToast(null)}>×</button>
        </div>
      )}

      {confirmDialog?.isOpen && (
        <div className="modal-overlay" onClick={() => setConfirmDialog(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title font-sans" style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 8px 0' }}>{confirmDialog.title}</h3>
            <p className="modal-desc font-sans" style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '0 0 16px 0', lineHeight: 1.5 }}>{confirmDialog.message}</p>
            <div className="modal-actions">
              <button 
                className="btn-secondary fs-12 active-press" 
                onClick={() => setConfirmDialog(null)}
              >
                Cancel
              </button>
              <button 
                className="btn-primary fs-12 active-press" 
                style={{ backgroundColor: 'var(--error)', color: '#fff' }}
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {isActive && isDangerZone && (
        <div className="danger-vignette" style={{ opacity: vignetteIntensity }} />
      )}

      {/* Main slate panel */}
      <div className="danger-workspace">
        <header className="danger-workspace-header">
          <div className="danger-header-left">
            <span className="live-dot danger-dot" />
            <h2 className="danger-title font-serif">Danger Editor</h2>
            <span className="danger-threshold-badge fs-9">
              {targetSeconds}s Limit
            </span>
          </div>

          <div className="danger-header-stats">
            <div className="danger-stat">
              <span className="stat-label">Survival Time</span>
              <span className="stat-val font-mono">{timeSurvived}s</span>
            </div>
            <div className="danger-stat">
              <span className="stat-label">Words</span>
              <span className="stat-val font-mono">{wordCount}</span>
            </div>
            <div className="danger-stat">
              <span className="stat-label">Characters</span>
              <span className="stat-val font-mono">{charCount}</span>
            </div>
            <div className="danger-stat">
              <span className="stat-label">WPM</span>
              <span className="stat-val font-mono">{wpm}</span>
            </div>
            {goalType !== 'none' && (
              <div className="danger-stat">
                <span className="stat-label">Goal Target</span>
                <span className="stat-val font-mono">
                  {goalType === 'words' ? `${wordCount}/${goalValue} w` : `${timeSurvived}/${goalValue}s`}
                </span>
              </div>
            )}
          </div>

          <div className="danger-header-actions">
            <button 
              className="btn-secondary danger-action-reset fs-11"
              onClick={handleReset}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
        </header>

        {/* Timer status bar */}
        <div className="countdown-bar-wrapper">
          <div 
            className={`countdown-bar-fill ${isDangerZone ? 'danger' : isWarningZone ? 'warning' : 'safe'}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Text Area Writing Slate */}
        <div className="editor-slate-container">
          {isWiped ? (
            <div className="slate-message-overlay wipe-overlay">
              <Flame size={48} className="purge-icon-glow" />
              <h1 className="font-serif message-title">Draft Purged</h1>
              <p className="message-subtitle fs-13">
                purger triggered! All document contents have been wiped.
              </p>
              <button className="btn-primary fs-12 active-press" onClick={handleReset}>
                Start New Slate
              </button>
            </div>
          ) : isVictorious ? (
            <div className="slate-message-overlay success-overlay">
              <Sparkles size={48} className="victory-icon-glow" />
              <h1 className="font-serif message-title">Target Reached!</h1>
              <p className="message-subtitle fs-13">
                Congratulations! You completed your target goal. Deletion is now disarmed.
              </p>
              <div className="victory-actions">
                <button className="btn-primary fs-12 active-press" onClick={handleSaveDraftToVault}>
                  <Save size={14} style={{ marginRight: '6px' }} /> Save to Vault
                </button>
                <button className="btn-secondary fs-12 active-press" onClick={() => handleCopyDraft(text)}>
                  <Copy size={14} style={{ marginRight: '6px' }} /> Copy Draft
                </button>
                <button className="btn-secondary fs-12 active-press" onClick={handleReset}>
                  Write Again
                </button>
              </div>
            </div>
          ) : null}

          <textarea
            className={`editor-slate font-serif ${isWiped || isVictorious || isPurgingText ? 'blur-slate' : ''}`}
            placeholder="Focus editor and begin typing... If you stop, you fail."
            value={text}
            onChange={handleTextChange}
            disabled={isWiped || isVictorious || isPurgingText}
            autoFocus
          />

          {!isActive && !isWiped && !isVictorious && (
            <div className="start-prompt-indicator">
              <div className="pulse-circle" />
              <span className="fs-11">PURGER SYSTEM STANDBY - START TYPING TO ARM</span>
            </div>
          )}
        </div>
      </div>

      {/* Sync Control & Diagnostics Panel */}
      <div className="danger-sidebar">
        {/* Audio control configurations */}
        <div className="sidebar-section">
          <h3 className="section-title fs-9">Aural Haptics</h3>
          <div className="session-rules-card" style={{ gap: '8px' }}>
            <div className="rule-field-group">
              <label className="rule-label">Audio Volume</label>
              <div className="sound-selector-row">
                {(['off', 'low', 'medium', 'high'] as const).map(vol => (
                  <button 
                    key={vol}
                    className={`sound-btn ${volumeLevel === vol ? 'active' : ''}`}
                    onClick={() => setVolumeLevel(vol)}
                  >
                    {vol.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="rule-field-group">
              <label className="rule-label">Typewriter Profile</label>
              <div className="sound-selector-row">
                {(['butterfly', 'mechanical', 'typewriter'] as const).map(prof => (
                  <button 
                    key={prof}
                    className={`sound-btn ${soundProfile === prof ? 'active' : ''}`}
                    onClick={() => setSoundProfile(prof)}
                  >
                    {prof.substring(0, 5).toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sync Settings */}
        <div className="sidebar-section">
          <h3 className="section-title fs-9">Connectors & Sync</h3>
          
          <div className="connection-list">
            <div className="connection-card">
              <div className="conn-header">
                <div className="conn-title-wrapper">
                  <span className={`status-dot ${gdocConnected ? 'active' : ''}`} />
                  <span className="conn-name">Google Docs API</span>
                </div>
                <span className="conn-status-badge fs-9">MOCK SYNC</span>
              </div>
              <div className="conn-body">
                <div className="conn-input-row">
                  <Link size={12} className="input-icon" />
                  <input
                    type="text"
                    className="conn-field font-mono"
                    placeholder="Doc ID target..."
                    value={gdocId}
                    onChange={(e) => {
                      setGdocId(e.target.value);
                      localStorage.setItem('danger_gdoc_id', e.target.value);
                      setGdocConnected(e.target.value.trim().length > 0);
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="connection-card">
              <div className="conn-header">
                <div className="conn-title-wrapper">
                  <span className={`status-dot ${msdocConnected ? 'active' : ''}`} />
                  <span className="conn-name">MS Word (OneDrive)</span>
                </div>
                <span className="conn-status-badge fs-9">MOCK SYNC</span>
              </div>
              <div className="conn-body">
                <div className="conn-input-row">
                  <Link size={12} className="input-icon" />
                  <input
                    type="text"
                    className="conn-field font-mono"
                    placeholder="OneDrive shared path..."
                    value={msdocId}
                    onChange={(e) => {
                      setMsdocId(e.target.value);
                      localStorage.setItem('danger_msdoc_id', e.target.value);
                      setMsdocConnected(e.target.value.trim().length > 0);
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="connection-card">
              <div className="conn-header">
                <div className="conn-title-wrapper">
                  <span className={`status-dot ${webhookConnected ? 'active' : ''}`} />
                  <span className="conn-name">Webhook Sync</span>
                </div>
                <span className="conn-status-badge fs-9">
                  {webhookTestStatus ? webhookTestStatus : 'REAL POST'}
                </span>
              </div>
              <div className="conn-body">
                <div className="conn-input-row" style={{ marginBottom: '6px' }}>
                  <Link size={12} className="input-icon" />
                  <input
                    type="text"
                    className="conn-field font-mono"
                    placeholder="https://webhook.site/..."
                    value={webhookUrl}
                    onChange={(e) => {
                      setWebhookUrl(e.target.value);
                      localStorage.setItem('danger_webhook_url', e.target.value);
                      setWebhookConnected(e.target.value.trim().length > 0);
                      setWebhookTestStatus('');
                    }}
                  />
                </div>
                {webhookConnected && (
                  <button 
                    className="sound-btn" 
                    style={{ width: '100%', padding: '6px' }}
                    onClick={testWebhookConnection}
                    disabled={isTestingWebhook}
                  >
                    {isTestingWebhook ? 'Pinging...' : 'Ping Test Connection'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Goal configs */}
        <div className="sidebar-section">
          <h3 className="section-title fs-9">Session Rules</h3>
          <div className="session-rules-card">
            <div className="rule-field-group">
              <label className="rule-label">Purge Time Threshold</label>
              <select 
                className="rule-select"
                value={targetSeconds} 
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setTargetSeconds(val);
                  setTimeLeft(val);
                  addLog('system', `Purger time threshold changed to ${val}s.`);
                }}
                disabled={isActive}
              >
                <option value={5}>5 Seconds (Extreme)</option>
                <option value={9}>9 Seconds (Default)</option>
                <option value={15}>15 Seconds (Normal)</option>
                <option value={30}>30 Seconds (Relaxed)</option>
              </select>
            </div>

            <div className="rule-field-group">
              <label className="rule-label">Survival Goal Target</label>
              <select 
                className="rule-select"
                value={goalType} 
                onChange={(e) => {
                  setGoalType(e.target.value as 'none' | 'words' | 'time');
                  addLog('system', `Target goal setting changed to: ${e.target.value}`);
                }}
                disabled={isActive}
              >
                <option value="none">None (Infinite Danger)</option>
                <option value="words">Word Count Target</option>
                <option value="time">Survival Time Target</option>
              </select>
            </div>

            {goalType !== 'none' && (
              <div className="rule-field-group">
                <label className="rule-label">
                  Goal Target ({goalType === 'words' ? 'Words' : 'Seconds'})
                </label>
                <input
                  type="number"
                  className="rule-input"
                  min={1}
                  value={goalValue}
                  onChange={(e) => setGoalValue(Math.max(1, parseInt(e.target.value) || 0))}
                  disabled={isActive}
                />
              </div>
            )}
          </div>
        </div>

        {/* Local database vault display */}
        <div className="sidebar-section">
          <div className="log-console-header">
            <h3 className="section-title fs-9">Saved Vault History</h3>
            <History size={12} className="input-icon" />
          </div>

          <div className="vault-list">
            {vaultDrafts.length === 0 ? (
              <div className="fs-10" style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '16px' }}>
                No saved drafts in vault yet. Surving a target goal unlocks vault saves!
              </div>
            ) : (
              vaultDrafts.map(draft => (
                <div key={draft.id} className="vault-item">
                  <div className="vault-item-header">
                    <span>{new Date(draft.timestamp).toLocaleDateString()}</span>
                    <span>{draft.wordCount} words ({draft.targetSeconds}s mode)</span>
                  </div>
                  <div className="vault-item-content font-serif">
                    {draft.content}
                  </div>
                  <div className="vault-item-actions">
                    <button 
                      className="sound-btn" 
                      onClick={() => handleCopyDraft(draft.content)}
                      title="Copy content"
                    >
                      Copy
                    </button>
                    <button 
                      className="sound-btn" 
                      style={{ color: 'var(--error)' }}
                      onClick={() => handleDeleteVaultItem(draft.id)}
                      title="Delete draft"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sync logs console */}
        <div className="sidebar-section log-console-section">
          <div className="log-console-header">
            <h3 className="section-title fs-9">Diagnostic Logs</h3>
            {isSyncing && <span className="syncing-indicator-dot" />}
          </div>
          <div className="console-log-viewport font-mono">
            {logs.map((log) => (
              <div key={log.id} className={`log-line ${log.category} ${log.isError ? 'error-line' : ''}`}>
                <span className="log-time">[{log.time}]</span>{' '}
                <span className="log-cat font-sans">{log.category.toUpperCase()}</span>{' '}
                <span className="log-msg">{log.text}</span>
              </div>
            ))}
            <div ref={consoleEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default DangerWriter;
