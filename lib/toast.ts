import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info";

export type ToastMessage = {
  id: string;
  variant: ToastVariant;
  message: string;
};

type ToastState = {
  toasts: ToastMessage[];
  push: (message: string, variant?: ToastVariant, durationMs?: number) => string;
  dismiss: (id: string) => void;
};

const MAX_TOASTS = 4;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let nextId = 0;

function clearTimer(id: string) {
  const timer = timers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(id);
  }
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (message, variant = "info", durationMs = 5000) => {
    const id = `toast-${Date.now()}-${nextId++}`;
    const toast: ToastMessage = { id, variant, message };
    set((state) => ({
      toasts: [...state.toasts, toast].slice(-MAX_TOASTS),
    }));
    if (durationMs > 0) {
      timers.set(
        id,
        setTimeout(() => {
          timers.delete(id);
          get().dismiss(id);
        }, durationMs),
      );
      // If the cap pushed older toasts out, clean up their timers too.
      for (const [timerId, timer] of timers) {
        if (!get().toasts.some((item) => item.id === timerId)) {
          clearTimeout(timer);
          timers.delete(timerId);
        }
      }
    }
    return id;
  },
  dismiss: (id) => {
    clearTimer(id);
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));

export const toast = {
  success(message: string, durationMs?: number) {
    return useToastStore.getState().push(message, "success", durationMs);
  },
  error(message: string, durationMs?: number) {
    return useToastStore.getState().push(message, "error", durationMs);
  },
  info(message: string, durationMs?: number) {
    return useToastStore.getState().push(message, "info", durationMs);
  },
  dismiss(id: string) {
    useToastStore.getState().dismiss(id);
  },
};
