import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalibrationOverlay } from './components/CalibrationOverlay';
import { DemoConsole } from './components/DemoConsole';
import { Footer } from './components/Footer';
import { GlideCursor } from './components/GlideCursor';
import { LandingPage } from './components/landing/LandingPage';
import { SyncAccountModal } from './components/SyncAccountModal';
import { TopControlBar } from './components/TopControlBar';
import { useGlidePipeline } from './hooks/useGlidePipeline';
import { useSwitchScanner } from './hooks/useSwitchScanner';
import { useWebcamTracker } from './hooks/useWebcamTracker';
import { getTranslations } from './i18n';
import { IDENTITY_AFFINE } from './pipeline/calibration';
import { useSpeechEngine } from './speech/speechEngine';
import { deleteLastUnit } from './speech/wordPredictor';
import {
  createDefaultLocalState,
  GlideLocalState,
  loadLocalState,
  LocalProfile,
  saveLocalState,
} from './storage/indexedDb';
import {
  AuthUser,
  deleteAccount,
  exportAccountData,
  loginAccount,
  logoutAccount,
  pushSyncData,
  refreshSession,
  registerAccount,
  updateRemoteConsent,
} from './storage/syncClient';
import {
  AffineMatrix,
  AppView,
  DEFAULT_SETTINGS,
  DemoSubMode,
  GestureEvent,
  GlideSettings,
  TrackingSourceKind,
} from './types/glide';

export function App() {
  const [localState, setLocalState] = useState<GlideLocalState>(createDefaultLocalState);
  const [hydrated, setHydrated] = useState(false);

  const [view, setView] = useState<AppView>('home');
  const [paused, setPaused] = useState<boolean>(false);
  const [sourceKind, setSourceKind] = useState<TrackingSourceKind>('demo');
  const [demoSubMode, setDemoSubMode] = useState<DemoSubMode>('mouse');
  const [calibrationOpen, setCalibrationOpen] = useState<boolean>(false);
  const [syncModalOpen, setSyncModalOpen] = useState<boolean>(false);

  const [composedText, setComposedText] = useState<string>('');
  const composedTextRef = useRef<string>('');
  composedTextRef.current = composedText;

  const [lastAction, setLastAction] = useState<string>('Ready');
  const [spokenBanner, setSpokenBanner] = useState<string | null>(null);

  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [syncStatusMessage, setSyncStatusMessage] = useState<string | null>(null);

  // Hydrate offline-first state from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void loadLocalState().then((loaded) => {
      if (!active) return;
      setLocalState(loaded);
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist to IndexedDB whenever state updates post-hydration
  useEffect(() => {
    if (!hydrated) return;
    void saveLocalState(localState);
  }, [localState, hydrated]);

  // Attempt silent session refresh if user previously opted into an account
  useEffect(() => {
    let active = true;
    void refreshSession()
      .then((res) => {
        if (!active) return;
        setAuthUser(res.user);
        setAccessToken(res.accessToken);
        setLocalState((prev) => ({ ...prev, syncConsent: res.user.syncConsent }));
      })
      .catch(() => {
        // Expected when running completely offline / without an account
      });
    return () => {
      active = false;
    };
  }, []);

  // Track online/offline status
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const activeProfile: LocalProfile = useMemo(() => {
    return (
      localState.profiles.find((p) => p.id === localState.activeProfileId) ??
      localState.profiles[0]
    );
  }, [localState.profiles, localState.activeProfileId]);

  const language = localState.language;
  const settings = activeProfile?.settings ?? DEFAULT_SETTINGS;
  const calibration = activeProfile?.calibration ?? IDENTITY_AFFINE;
  const calibrationError = activeProfile?.calibrationError ?? null;
  const isCalibrated =
    calibrationError !== null ||
    calibration.a !== 1 ||
    calibration.d !== 1 ||
    calibration.tx !== 0 ||
    calibration.ty !== 0;

  const t = getTranslations(language);
  const speech = useSpeechEngine(language);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const mutateActiveProfile = useCallback(
    (updater: (profile: LocalProfile) => LocalProfile) => {
      setLocalState((prev) => ({
        ...prev,
        pendingSync: prev.syncConsent ? true : prev.pendingSync,
        profiles: prev.profiles.map((p) =>
          p.id === prev.activeProfileId ? updater(p) : p
        ),
      }));
    },
    []
  );

  const handleUpdateSettings = useCallback(
    (next: Partial<GlideSettings>) => {
      mutateActiveProfile((p) => ({
        ...p,
        settings: { ...p.settings, ...next },
      }));
    },
    [mutateActiveProfile]
  );

  const handleSelectProfile = useCallback((profileId: string) => {
    setLocalState((prev) => ({ ...prev, activeProfileId: profileId }));
  }, []);

  const handleCreateProfile = useCallback((name: string) => {
    const id = `profile-${Date.now().toString(36)}`;
    setLocalState((prev) => {
      const current =
        prev.profiles.find((p) => p.id === prev.activeProfileId) ?? prev.profiles[0];
      const nextProfile: LocalProfile = {
        id,
        name,
        environment: 'custom',
        isDefault: false,
        settings: { ...(current?.settings ?? DEFAULT_SETTINGS) },
        calibration: { ...(current?.calibration ?? IDENTITY_AFFINE) },
        calibrationError: current?.calibrationError ?? null,
      };
      return {
        ...prev,
        profiles: [...prev.profiles, nextProfile],
        activeProfileId: id,
        pendingSync: prev.syncConsent ? true : prev.pendingSync,
      };
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setComposedText((prev) => deleteLastUnit(prev));
  }, []);

  const handleSaveCustomPhrase = useCallback(
    (phrase: string) => {
      const clean = phrase.trim();
      if (!clean) return;
      setLocalState((prev) => {
        const list = prev.customPhrases[prev.language];
        if (list.includes(clean)) return prev;
        return {
          ...prev,
          pendingSync: prev.syncConsent ? true : prev.pendingSync,
          customPhrases: {
            ...prev.customPhrases,
            [prev.language]: [clean, ...list],
          },
        };
      });
    },
    []
  );

  const handleRemoveCustomPhrase = useCallback((phrase: string) => {
    setLocalState((prev) => ({
      ...prev,
      pendingSync: prev.syncConsent ? true : prev.pendingSync,
      customPhrases: {
        ...prev.customPhrases,
        [prev.language]: prev.customPhrases[prev.language].filter(
          (item) => item !== phrase
        ),
      },
    }));
  }, []);

  const handleSpeak = useCallback(
    (textOverride?: string) => {
      const text = (textOverride ?? composedTextRef.current).trim();
      if (!text) return;
      setSpokenBanner(`🔊 ${text}`);
      window.setTimeout(() => setSpokenBanner(null), 2600);
      speech.speak(text);
    },
    [speech]
  );

  const handleGestureEvent = useCallback(
    (event: GestureEvent, targetLabel: string | null) => {
      if (event.type === 'dwell_click') {
        setLastAction(`${t.actions.clicked}: ${targetLabel ?? 'target'}`);
      } else if (event.type === 'blink_click') {
        setLastAction(`${t.actions.blinkClicked}: ${targetLabel ?? 'target'}`);
      } else if (event.type === 'mouth_speak') {
        setLastAction(t.actions.mouthSpeak);
        handleSpeak();
      } else if (event.type === 'brow_delete') {
        setLastAction(t.actions.browDelete);
        handleBackspace();
      }
    },
    [t, handleSpeak, handleBackspace]
  );

  const {
    output,
    hoveredLabel,
    pushFrame,
    setDemoGestures,
    setDemoManualHead,
  } = useGlidePipeline({
    active: view === 'control',
    paused: paused || calibrationOpen || syncModalOpen,
    sourceKind,
    demoSubMode,
    settings,
    calibration,
    onGestureEvent: handleGestureEvent,
  });

  const webcamState = useWebcamTracker({
    enabled: view === 'control' && sourceKind === 'webcam',
    onFrame: pushFrame,
  });

  const handleCalibrationComplete = useCallback(
    (matrix: AffineMatrix, meanError: number) => {
      mutateActiveProfile((p) => ({
        ...p,
        calibration: matrix,
        calibrationError: meanError,
      }));
    },
    [mutateActiveProfile]
  );

  const handleCalibrationReset = useCallback(() => {
    mutateActiveProfile((p) => ({
      ...p,
      calibration: { ...IDENTITY_AFFINE },
      calibrationError: null,
    }));
  }, [mutateActiveProfile]);

  const handleSyncNow = useCallback(async () => {
    if (!accessToken || !localState.syncConsent || !online) return;
    const res = await pushSyncData(accessToken, localState);
    setLocalState((prev) => ({
      ...prev,
      pendingSync: false,
      lastSyncedAt: res.syncedAt,
    }));
    setSyncStatusMessage('Synced settings, profiles, calibration & phrases.');
  }, [accessToken, localState, online]);

  // Auto-sync when back online with explicit consent
  useEffect(() => {
    if (online && accessToken && localState.syncConsent && localState.pendingSync) {
      void handleSyncNow().catch(() => undefined);
    }
  }, [online, accessToken, localState.syncConsent, localState.pendingSync, handleSyncNow]);

  const { scanState, triggerSelect, cancelToRows } = useSwitchScanner({
    enabled: view === 'control' && settings.switchScanEnabled,
    paused: paused || calibrationOpen || syncModalOpen,
    intervalMs: settings.switchScanIntervalMs,
    onSelectFeedback: (label) => {
      setLastAction(
        label === 'row_selected' ? t.actions.rowSelected : `${t.actions.clicked}: ${label}`
      );
    },
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        setPaused((prev) => !prev);
      } else if (settings.switchScanEnabled && view === 'control') {
        if (e.code === 'Space') {
          e.preventDefault();
          triggerSelect();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          cancelToRows();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.switchScanEnabled, view, triggerSelect, cancelToRows]);

  return (
    <div className="flex min-h-screen flex-col bg-[#060b18] text-slate-100">
      <TopControlBar
        t={t}
        view={view}
        paused={paused}
        language={language}
        sourceKind={sourceKind}
        lastAction={lastAction}
        switchScanEnabled={settings.switchScanEnabled}
        onTogglePause={() => setPaused((p) => !p)}
        onGoHome={() => setView('home')}
        onOpenControl={() => setView('control')}
        onToggleLanguage={() =>
          setLocalState((prev) => ({
            ...prev,
            language: prev.language === 'en' ? 'ta' : 'en',
            pendingSync: prev.syncConsent ? true : prev.pendingSync,
          }))
        }
        onOpenSync={() => setSyncModalOpen(true)}
        onSwitchSelect={triggerSelect}
      />

      <div className="flex-1">
        <AnimatePresence mode="wait">
          {view === 'home' ? (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <LandingPage
                t={t}
                onLaunchDemo={() => {
                  setSourceKind('demo');
                  setView('control');
                }}
                onLaunchWebcam={() => {
                  setSourceKind('webcam');
                  setView('control');
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="control"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <DemoConsole
                t={t}
                language={language}
                profiles={localState.profiles}
                activeProfileId={localState.activeProfileId}
                sourceKind={sourceKind}
                demoSubMode={demoSubMode}
                settings={settings}
                output={output}
                hoveredLabel={hoveredLabel}
                composedText={composedText}
                customPhrases={localState.customPhrases[language]}
                tamilVoiceAvailable={speech.tamilVoiceAvailable}
                speechRate={speech.rate}
                spokenBanner={spokenBanner}
                scanState={scanState}
                webcamState={{
                  status: webcamState.status,
                  errorMessage: webcamState.errorMessage,
                  workerMode: webcamState.workerMode,
                  faceDetected: webcamState.faceDetected,
                }}
                videoRef={webcamState.videoRef}
                isCalibrated={isCalibrated}
                calibrationError={calibrationError}
                onSelectProfile={handleSelectProfile}
                onCreateProfile={handleCreateProfile}
                onChangeSourceKind={setSourceKind}
                onOpenCalibration={() => setCalibrationOpen(true)}
                onChangeDemoSubMode={setDemoSubMode}
                onChangeSettings={handleUpdateSettings}
                onChangeText={setComposedText}
                onBackspace={handleBackspace}
                onSpeak={handleSpeak}
                onStopSpeech={speech.stop}
                onChangeSpeechRate={speech.setRate}
                onSaveCustomPhrase={handleSaveCustomPhrase}
                onRemoveCustomPhrase={handleRemoveCustomPhrase}
                onSetDemoGestures={setDemoGestures}
                onSetManualHead={setDemoManualHead}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <CalibrationOverlay
        t={t}
        open={calibrationOpen}
        output={output}
        onComplete={handleCalibrationComplete}
        onReset={handleCalibrationReset}
        onClose={() => setCalibrationOpen(false)}
      />

      <SyncAccountModal
        t={t}
        open={syncModalOpen}
        online={online}
        user={authUser}
        syncConsent={localState.syncConsent}
        pendingSync={localState.pendingSync}
        lastSyncedAt={localState.lastSyncedAt}
        statusMessage={syncStatusMessage}
        onClose={() => {
          setSyncModalOpen(false);
          setSyncStatusMessage(null);
        }}
        onLogin={async (email, password) => {
          const res = await loginAccount(email, password);
          setAuthUser(res.user);
          setAccessToken(res.accessToken);
          setLocalState((prev) => ({ ...prev, syncConsent: res.user.syncConsent }));
        }}
        onRegister={async (email, password, consent) => {
          const res = await registerAccount(email, password, consent);
          setAuthUser(res.user);
          setAccessToken(res.accessToken);
          setLocalState((prev) => ({ ...prev, syncConsent: res.user.syncConsent }));
        }}
        onLogout={async () => {
          if (accessToken) await logoutAccount(accessToken).catch(() => undefined);
          setAuthUser(null);
          setAccessToken(null);
        }}
        onToggleConsent={async (consent) => {
          setLocalState((prev) => ({ ...prev, syncConsent: consent }));
          if (accessToken) {
            const res = await updateRemoteConsent(accessToken, consent);
            setAuthUser(res.user);
          }
        }}
        onSyncNow={handleSyncNow}
        onExportData={async () => {
          if (!accessToken) return;
          const data = await exportAccountData(accessToken);
          const blob = new Blob([JSON.stringify(data, null, 2)], {
            type: 'application/json',
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'glide-export.json';
          a.click();
          URL.revokeObjectURL(url);
        }}
        onDeleteAccount={async () => {
          if (!accessToken) return;
          await deleteAccount(accessToken);
          setAuthUser(null);
          setAccessToken(null);
          setLocalState((prev) => ({ ...prev, syncConsent: false, pendingSync: false }));
          setSyncStatusMessage('Cloud account deleted.');
        }}
      />

      <GlideCursor
        output={output}
        paused={paused}
        visible={view === 'control' && !calibrationOpen && !syncModalOpen}
      />

      <Footer t={t} />
    </div>
  );
}

export default App;
