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
      {state.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-8 max-w-sm mx-4">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-primary/30 rounded-full"></div>
                <div className="absolute top-0 left-0 w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
              <div className="text-center space-y-2">
                <p className="text-lg font-semibold text-foreground">
                  {state.message || "กำลังโหลด..."}
                </p>
                <p className="text-sm text-muted-foreground">
                  กรุณารอสักครู่ อย่ากดออกหรือรีเฟรชหน้า
                </p>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary to-blue-500 rounded-full animate-pulse" />
              </div>
            </div>
          </div>
        </div>
      )}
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
