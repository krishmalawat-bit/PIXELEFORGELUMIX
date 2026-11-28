/**
 * Undo / Redo History Stack for PixelForge Editor & Color Grading
 * Supports Ctrl+Z / Ctrl+Shift+Z across adjustments, grading, cinematic FX, filter, crop/transform, overlays, and bitmap edits.
 */

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function cloneOverlays(overlays) {
  return (overlays || []).map(item => ({ ...item }));
}

function cloneCanvas(source) {
  if (!source) return null;
  const c = document.createElement('canvas');
  c.width = source.width;
  c.height = source.height;
  c.getContext('2d').drawImage(source, 0, 0);
  return c;
}

export class HistoryManager {
  constructor(maxSteps = 35) {
    this.maxSteps = maxSteps;
    this.undoStack = [];
    this.redoStack = [];
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const info = {
      canUndo: this.undoStack.length > 1,
      canRedo: this.redoStack.length > 0,
      undoCount: this.undoStack.length,
      redoCount: this.redoStack.length
    };
    this.listeners.forEach(fn => fn(info));
  }

  createSnapshot(editorState, label = 'Edit', cloneBitmap = false) {
    const prev = this.undoStack[this.undoStack.length - 1];
    const sourceCanvas = cloneBitmap
      ? cloneCanvas(editorState.sourceCanvas)
      : (prev && prev.sourceCanvas === editorState.sourceCanvas ? prev.sourceCanvas : editorState.sourceCanvas);

    return {
      label,
      sourceCanvas,
      adjustments: deepClone(editorState.adjustments),
      grading: deepClone(editorState.grading),
      cinematicFx: deepClone(editorState.cinematicFx),
      cropTransform: deepClone(editorState.cropTransform),
      activeFilter: deepClone(editorState.activeFilter),
      overlays: cloneOverlays(editorState.overlays)
    };
  }

  reset(editorState, label = 'Initial') {
    this.undoStack = [this.createSnapshot(editorState, label, true)];
    this.redoStack = [];
    this.notify();
  }

  push(editorState, label = 'Edit', cloneBitmap = false) {
    const snap = this.createSnapshot(editorState, label, cloneBitmap);
    this.undoStack.push(snap);
    if (this.undoStack.length > this.maxSteps) {
      this.undoStack.shift();
    }
    this.redoStack = [];
    this.notify();
  }

  undo() {
    if (this.undoStack.length <= 1) return null;
    const current = this.undoStack.pop();
    this.redoStack.push(current);
    const target = this.undoStack[this.undoStack.length - 1];
    this.notify();
    return this._restoreSnapshot(target);
  }

  redo() {
    if (this.redoStack.length === 0) return null;
    const target = this.redoStack.pop();
    this.undoStack.push(target);
    this.notify();
    return this._restoreSnapshot(target);
  }

  _restoreSnapshot(snap) {
    return {
      sourceCanvas: snap.sourceCanvas,
      adjustments: deepClone(snap.adjustments),
      grading: deepClone(snap.grading),
      cinematicFx: deepClone(snap.cinematicFx),
      cropTransform: deepClone(snap.cropTransform),
      activeFilter: deepClone(snap.activeFilter),
      overlays: cloneOverlays(snap.overlays)
    };
  }
}

export const editorHistory = new HistoryManager(35);
