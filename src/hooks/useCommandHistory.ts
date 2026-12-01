import { useState, useRef, useCallback, useEffect } from 'react';
import {
  ModifierStackState,
  CompositingSettings,
  ReconstructionSettings,
  HistorySnapshot,
} from '../types';

export interface HistoryDomainState {
  modifiers: ModifierStackState;
  compositing: CompositingSettings;
  reconstruction: ReconstructionSettings;
}

const MAX_HISTORY_ENTRIES = 60;
const DEBOUNCE_MS = 300;

function cloneDomainState(state: HistoryDomainState): HistoryDomainState {
  return {
    modifiers: {
      ...state.modifiers,
      booleanModifiers: (state.modifiers.booleanModifiers || []).map((bm) => ({
        ...bm,
        positionMm: { ...bm.positionMm },
        dimensionsMm: { ...bm.dimensionsMm },
        rotationDeg: { ...bm.rotationDeg },
      })),
    },
    compositing: { ...state.compositing },
    reconstruction: {
      ...state.reconstruction,
      dimensionsMm: { ...state.reconstruction.dimensionsMm },
    },
  };
}

function statesEqual(a: HistoryDomainState, b: HistoryDomainState): boolean {
  return (
    JSON.stringify(a.modifiers) === JSON.stringify(b.modifiers) &&
    JSON.stringify(a.compositing) === JSON.stringify(b.compositing) &&
    JSON.stringify(a.reconstruction) === JSON.stringify(b.reconstruction)
  );
}

export function useCommandHistory(initialState: HistoryDomainState) {
  const initialSnapshot: HistorySnapshot = {
    label: 'Initial State',
    ...cloneDomainState(initialState),
  };

  const [liveState, setLiveState] = useState<HistoryDomainState>(() =>
    cloneDomainState(initialState)
  );
  const [history, setHistory] = useState<HistorySnapshot[]>([initialSnapshot]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Refs for synchronous, closure-safe updates
  const liveRef = useRef<HistoryDomainState>(liveState);
  const historyRef = useRef<HistorySnapshot[]>(history);
  const indexRef = useRef<number>(0);
  const debounceTimerRef = useRef<number | null>(null);
  const pendingLabelRef = useRef<string>('Adjust Settings');

  const clearPendingTimer = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearPendingTimer();
  }, []);

  const commitSnapshot = useCallback((stateToCommit: HistoryDomainState, label: string) => {
    const curHistory = historyRef.current;
    const curIndex = indexRef.current;
    const currentTip = curHistory[curIndex];

    if (currentTip && statesEqual(currentTip, stateToCommit)) {
      return;
    }

    const nextSnapshot: HistorySnapshot = {
      label,
      ...cloneDomainState(stateToCommit),
    };

    const truncated = curHistory.slice(0, curIndex + 1);
    truncated.push(nextSnapshot);

    const bounded =
      truncated.length > MAX_HISTORY_ENTRIES
        ? truncated.slice(truncated.length - MAX_HISTORY_ENTRIES)
        : truncated;

    const nextIdx = bounded.length - 1;
    historyRef.current = bounded;
    indexRef.current = nextIdx;
    setHistory(bounded);
    setHistoryIndex(nextIdx);
  }, []);

  const applyDomainChange = useCallback(
    (
      updater: (prev: HistoryDomainState) => HistoryDomainState,
      label: string,
      commitImmediate = true
    ) => {
      const nextState = cloneDomainState(updater(liveRef.current));
      liveRef.current = nextState;
      setLiveState(nextState);

      clearPendingTimer();

      if (commitImmediate) {
        commitSnapshot(nextState, label);
      } else {
        pendingLabelRef.current = label;
        debounceTimerRef.current = window.setTimeout(() => {
          debounceTimerRef.current = null;
          commitSnapshot(liveRef.current, pendingLabelRef.current);
        }, DEBOUNCE_MS);
      }
    },
    [commitSnapshot]
  );

  const updateModifiers = useCallback(
    (
      next: ModifierStackState | ((prev: ModifierStackState) => ModifierStackState),
      label = 'Modifiers Adjustment',
      commitImmediate = true
    ) => {
      applyDomainChange(
        (prev) => ({
          ...prev,
          modifiers: typeof next === 'function' ? next(prev.modifiers) : next,
        }),
        label,
        commitImmediate
      );
    },
    [applyDomainChange]
  );

  const updateCompositing = useCallback(
    (
      next: CompositingSettings | ((prev: CompositingSettings) => CompositingSettings),
      label = 'Compositing Adjustment',
      commitImmediate = true
    ) => {
      applyDomainChange(
        (prev) => ({
          ...prev,
          compositing: typeof next === 'function' ? next(prev.compositing) : next,
        }),
        label,
        commitImmediate
      );
    },
    [applyDomainChange]
  );

  const updateReconstruction = useCallback(
    (
      next: ReconstructionSettings | ((prev: ReconstructionSettings) => ReconstructionSettings),
      label = 'Reconstruction Settings',
      commitImmediate = true
    ) => {
      applyDomainChange(
        (prev) => ({
          ...prev,
          reconstruction: typeof next === 'function' ? next(prev.reconstruction) : next,
        }),
        label,
        commitImmediate
      );
    },
    [applyDomainChange]
  );

  const undo = useCallback((): string | null => {
    // If there is an uncommitted debounced edit, commit it first so Redo can restore it,
    // and then step back to the previous committed snapshot.
    if (debounceTimerRef.current !== null) {
      clearPendingTimer();
      const curTip = historyRef.current[indexRef.current];
      if (curTip && !statesEqual(curTip, liveRef.current)) {
        commitSnapshot(liveRef.current, pendingLabelRef.current);
      }
    }

    const curIdx = indexRef.current;
    if (curIdx <= 0) return null;

    const undoneLabel = historyRef.current[curIdx].label;
    const prevIdx = curIdx - 1;
    const targetSnapshot = historyRef.current[prevIdx];
    const restored = cloneDomainState(targetSnapshot);

    indexRef.current = prevIdx;
    liveRef.current = restored;
    setHistoryIndex(prevIdx);
    setLiveState(restored);

    return undoneLabel;
  }, [commitSnapshot]);

  const redo = useCallback((): string | null => {
    clearPendingTimer();

    const curIdx = indexRef.current;
    const curHistory = historyRef.current;
    if (curIdx >= curHistory.length - 1) return null;

    const nextIdx = curIdx + 1;
    const targetSnapshot = curHistory[nextIdx];
    const restored = cloneDomainState(targetSnapshot);

    indexRef.current = nextIdx;
    liveRef.current = restored;
    setHistoryIndex(nextIdx);
    setLiveState(restored);

    return targetSnapshot.label;
  }, []);

  const hasPendingDirty =
    debounceTimerRef.current !== null ||
    (history[historyIndex] ? !statesEqual(history[historyIndex], liveState) : false);

  const canUndo = historyIndex > 0 || hasPendingDirty;
  const canRedo = historyIndex < history.length - 1;
  const undoLabel =
    hasPendingDirty && pendingLabelRef.current
      ? pendingLabelRef.current
      : historyIndex > 0
      ? history[historyIndex].label
      : null;
  const redoLabel = canRedo ? history[historyIndex + 1].label : null;

  return {
    modifiers: liveState.modifiers,
    compositing: liveState.compositing,
    reconstruction: liveState.reconstruction,
    updateModifiers,
    updateCompositing,
    updateReconstruction,
    undo,
    redo,
    canUndo,
    canRedo,
    undoLabel,
    redoLabel,
    historyIndex,
    historyLength: history.length,
  };
}
