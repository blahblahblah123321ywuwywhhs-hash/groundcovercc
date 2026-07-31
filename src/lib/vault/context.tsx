"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  loadVaultEntries,
  saveVaultEntries,
  type VaultEntry,
} from "@/lib/vault/types";

interface VaultContextValue {
  entries: VaultEntry[];
  addEntry: (entry: Omit<VaultEntry, "addedAt"> & { addedAt?: number }) => void;
  removeEntry: (mint: string) => void;
}

const VaultContext = createContext<VaultContextValue | null>(null);

export function VaultProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<VaultEntry[]>([]);

  useEffect(() => {
    setEntries(loadVaultEntries());
  }, []);

  const addEntry = useCallback(
    (entry: Omit<VaultEntry, "addedAt"> & { addedAt?: number }) => {
      setEntries((prev) => {
        const next = [
          { ...entry, addedAt: entry.addedAt ?? Date.now() },
          ...prev.filter((item) => item.mint !== entry.mint),
        ];
        saveVaultEntries(next);
        return next;
      });
    },
    [],
  );

  const removeEntry = useCallback((mint: string) => {
    setEntries((prev) => {
      const next = prev.filter((item) => item.mint !== mint);
      saveVaultEntries(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ entries, addEntry, removeEntry }),
    [entries, addEntry, removeEntry],
  );

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

export function useVault() {
  const context = useContext(VaultContext);
  if (!context) {
    throw new Error("useVault must be used within VaultProvider");
  }
  return context;
}
