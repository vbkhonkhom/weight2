"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

interface LoadingState {
  isOpen: boolean;
  message?: string;
}

interface LoadingContextValue {
  showLoading: (message?: string) => void;
  hideLoading: () => void;
  withLoading: <T>(callback: () => Promise<T>, message?: string) => Promise<T>;
}

const LoadingOverlayContext = createContext<LoadingContextValue | undefined>(
  undefined,
);

export function LoadingOverlayProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<LoadingState>({ isOpen: false });

  const showLoading = useCallback((message?: string) => {
    setState({ isOpen: true, message });
  }, []);

  const hideLoading = useCallback(() => {
    setState({ isOpen: false });
  }, []);

  const withLoading = useCallback(
    async <T,>(callback: () => Promise<T>, message?: string): Promise<T> => {
      showLoading(message);
      try {
        return await callback();
      } finally {
        hideLoading();
      }
    },
    [showLoading, hideLoading],
  );

  const value = useMemo(
    () => ({ showLoading, hideLoading, withLoading }),
    [showLoading, hideLoading, withLoading],
  );

  return (
    <LoadingOverlayContext.Provider value={value}>
      {children}
      {state.isOpen ? (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-surface/70 backdrop-blur-md">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/40 bg-surface-elevated px-8 py-6 shadow-strong">
            <span className="h-10 w-10 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            <p className="text-sm font-medium text-primary">
              {state.message ?? "กำลังบันทึกข้อมูล..."}
            </p>
            <p className="text-xs text-muted">กรุณารอสักครู่ ข้อมูลจะอัปเดตทันที</p>
          </div>
        </div>
      ) : null}
    </LoadingOverlayContext.Provider>
  );
}

export function useGlobalLoading(): LoadingContextValue {
  const ctx = useContext(LoadingOverlayContext);
  if (!ctx) {
    throw new Error("useGlobalLoading must be used within LoadingOverlayProvider");
  }
  return ctx;
}
