import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { useGlidePipeline } from '../hooks/useGlidePipeline';
import { DEFAULT_SETTINGS, RawTrackingFrame } from '../types/glide';

describe('Glide App UI & Accessibility Integration', () => {
  it('renders landing page with Built by Jerin footer, launches Demo Control Screen, and toggles Tamil', async () => {
    // Ensure jsdom speechSynthesis reports zero Tamil voices
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        getVoices: () => [
          { lang: 'en-US', name: 'English', voiceURI: 'en', default: true, localService: true },
        ],
        cancel: vi.fn(),
        speak: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });

    render(<App />);

    // Footer on landing page
    expect(screen.getByText('Built by Jerin')).toBeInTheDocument();

    // Launch Demo Control Screen
    const launchButtons = screen.getAllByRole('button', { name: /Launch Demo Control Screen/i });
    fireEvent.click(launchButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Control Screen & Pipeline Sandbox/i)).toBeInTheDocument();
    });

    // Footer persists on control screen
    expect(screen.getByText('Built by Jerin')).toBeInTheDocument();

    // Always-reachable Pause & Home buttons
    const pauseBtn = screen.getByRole('button', { name: /Pause/i });
    fireEvent.click(pauseBtn);
    expect(screen.getByRole('button', { name: /Resume/i })).toBeInTheDocument();

    // Toggle to Tamil and verify Tamil keyboard + missing ta-IN voice alert
    const langBtn = screen.getByRole('button', { name: /Switch language/i });
    fireEvent.click(langBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/இந்த சாதனத்தில் தமிழ் \(ta-IN\) பேச்சு குரல் இல்லை/i)
      ).toBeInTheDocument();
    });

    // Tamil vowel & consonant keys rendered
    expect(screen.getByRole('button', { name: 'அ' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'க' })).toBeInTheDocument();

    // Return Home cleanly
    const homeBtn = screen.getByRole('button', { name: /முகப்பு/i });
    fireEvent.click(homeBtn);
    await waitFor(() => {
      expect(screen.getByText('Built by Jerin')).toBeInTheDocument();
    });
  });

  it('processes both Demo Mode and Webcam frames through the exact same useGlidePipeline hook', () => {
    const onGesture = vi.fn();

    const demoHook = renderHook(() =>
      useGlidePipeline({
        active: true,
        paused: false,
        sourceKind: 'demo',
        demoSubMode: 'manual',
        settings: { ...DEFAULT_SETTINGS, longBlinkMs: 300 },
        onGestureEvent: onGesture,
      })
    );

    const webcamHook = renderHook(() =>
      useGlidePipeline({
        active: true,
        paused: false,
        sourceKind: 'webcam',
        demoSubMode: 'manual',
        settings: { ...DEFAULT_SETTINGS, longBlinkMs: 300 },
        onGestureEvent: onGesture,
      })
    );

    const baseFrame: Omit<RawTrackingFrame, 'source'> = {
      timestamp: 100,
      headX: 0.62,
      headY: 0.38,
      leftEyeBlink: 0.9,
      rightEyeBlink: 0.9,
      mouthOpen: 0,
      browRaise: 0,
      confidence: 1,
    };

    act(() => {
      demoHook.result.current.pushFrame({ ...baseFrame, source: 'demo' });
      webcamHook.result.current.pushFrame({ ...baseFrame, source: 'webcam' });
      demoHook.result.current.pushFrame({ ...baseFrame, timestamp: 450, source: 'demo' });
      webcamHook.result.current.pushFrame({ ...baseFrame, timestamp: 450, source: 'webcam' });
    });

    expect(demoHook.result.current.output?.screenX).toBeCloseTo(
      webcamHook.result.current.output?.screenX ?? 0,
      5
    );
    expect(demoHook.result.current.output?.screenY).toBeCloseTo(
      webcamHook.result.current.output?.screenY ?? 0,
      5
    );
    expect(onGesture).toHaveBeenCalledTimes(2);
    expect(onGesture.mock.calls[0][0].type).toBe('blink_click');
    expect(onGesture.mock.calls[1][0].type).toBe('blink_click');
  });
});
