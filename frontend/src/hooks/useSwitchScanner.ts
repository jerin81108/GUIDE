import { useCallback, useEffect, useState } from 'react';
import { ScanState } from '../types/glide';

interface UseSwitchScannerOptions {
  enabled: boolean;
  paused: boolean;
  intervalMs: number;
  onSelectFeedback?: (label: string) => void;
}

export function useSwitchScanner({
  enabled,
  paused,
  intervalMs,
  onSelectFeedback,
}: UseSwitchScannerOptions) {
  const [scanState, setScanState] = useState<ScanState>({
    active: false,
    mode: 'row',
    rowIndex: 0,
    cellIndex: 0,
    rowCount: 0,
    cellCount: 0,
  });

  const clearAttributes = useCallback(() => {
    document
      .querySelectorAll('[data-scan-active-row="true"]')
      .forEach((el) => el.removeAttribute('data-scan-active-row'));
    document
      .querySelectorAll('[data-scan-active-cell="true"]')
      .forEach((el) => el.removeAttribute('data-scan-active-cell'));
  }, []);

  const getRows = useCallback((): HTMLElement[] => {
    return Array.from(document.querySelectorAll<HTMLElement>('[data-scan-row]')).filter(
      (el) => el.offsetParent !== null
    );
  }, []);

  const getCells = useCallback((rowEl: HTMLElement | undefined): HTMLElement[] => {
    if (!rowEl) return [];
    return Array.from(rowEl.querySelectorAll<HTMLElement>('[data-scan-cell]')).filter(
      (el) => el.offsetParent !== null && !(el as HTMLButtonElement).disabled
    );
  }, []);

  // Sync DOM highlight attributes whenever scanState changes
  useEffect(() => {
    clearAttributes();
    if (!enabled || paused) {
      setScanState((prev) => (prev.active ? { ...prev, active: false } : prev));
      return;
    }

    const rows = getRows();
    if (rows.length === 0) return;

    const safeRowIdx = scanState.rowIndex % rows.length;
    const activeRow = rows[safeRowIdx];
    activeRow.setAttribute('data-scan-active-row', 'true');

    if (scanState.mode === 'cell') {
      const cells = getCells(activeRow);
      if (cells.length > 0) {
        const safeCellIdx = scanState.cellIndex % cells.length;
        cells[safeCellIdx].setAttribute('data-scan-active-cell', 'true');
      }
    }

    return () => {
      clearAttributes();
    };
  }, [enabled, paused, scanState, clearAttributes, getRows, getCells]);

  // Periodic advance timer
  useEffect(() => {
    if (!enabled || paused) return;

    const timer = window.setInterval(() => {
      const rows = getRows();
      if (rows.length === 0) return;

      setScanState((prev) => {
        if (prev.mode === 'row') {
          const nextRow = (prev.rowIndex + 1) % rows.length;
          return {
            active: true,
            mode: 'row',
            rowIndex: nextRow,
            cellIndex: 0,
            rowCount: rows.length,
            cellCount: getCells(rows[nextRow]).length,
          };
        }

        const safeRow = prev.rowIndex % rows.length;
        const cells = getCells(rows[safeRow]);
        if (cells.length === 0) {
          return {
            active: true,
            mode: 'row',
            rowIndex: (safeRow + 1) % rows.length,
            cellIndex: 0,
            rowCount: rows.length,
            cellCount: 0,
          };
        }

        return {
          active: true,
          mode: 'cell',
          rowIndex: safeRow,
          cellIndex: (prev.cellIndex + 1) % cells.length,
          rowCount: rows.length,
          cellCount: cells.length,
        };
      });
    }, Math.max(400, intervalMs));

    return () => window.clearInterval(timer);
  }, [enabled, paused, intervalMs, getRows, getCells]);

  const triggerSelect = useCallback(() => {
    if (!enabled || paused) return;
    const rows = getRows();
    if (rows.length === 0) return;

    const safeRow = scanState.rowIndex % rows.length;
    const activeRow = rows[safeRow];
    const cells = getCells(activeRow);

    if (scanState.mode === 'row') {
      if (cells.length === 0) return;
      setScanState({
        active: true,
        mode: 'cell',
        rowIndex: safeRow,
        cellIndex: 0,
        rowCount: rows.length,
        cellCount: cells.length,
      });
      onSelectFeedback?.('row_selected');
    } else {
      if (cells.length > 0) {
        const safeCell = scanState.cellIndex % cells.length;
        const target = cells[safeCell];
        target.click();
        onSelectFeedback?.(target.getAttribute('aria-label') || target.textContent?.trim() || 'cell');
      }
      setScanState({
        active: true,
        mode: 'row',
        rowIndex: safeRow,
        cellIndex: 0,
        rowCount: rows.length,
        cellCount: cells.length,
      });
    }
  }, [enabled, paused, scanState, getRows, getCells, onSelectFeedback]);

  const cancelToRows = useCallback(() => {
    setScanState((prev) => ({
      ...prev,
      mode: 'row',
      cellIndex: 0,
    }));
  }, []);

  return {
    scanState,
    triggerSelect,
    cancelToRows,
  };
}
