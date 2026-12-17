"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CollectionName, TripData } from "@/lib/types";

type RefreshOptions = {
  showLoading?: boolean;
};

type SaveOptions = {
  // Skip the success notice (used for quick toggles such as checkboxes).
  silent?: boolean;
};

export type SyncStatus = "syncing" | "synced" | "error";

export type Notice = {
  id: number;
  kind: "success" | "error";
  message: string;
};

type TripContext = {
  data: TripData | null;
  loading: boolean;
  error: string | null;
  status: SyncStatus;
  notices: Notice[];
  refresh: (options?: RefreshOptions) => Promise<void>;
  save: (
    collection: CollectionName | "trip",
    method: "POST" | "PATCH" | "DELETE",
    body: Record<string, string>,
    options?: SaveOptions,
  ) => Promise<boolean>;
  patchLocal: (
    collection: CollectionName,
    id: string,
    changes: Record<string, string>,
  ) => void;
  dismissNotice: (id: number) => void;
};

const Context = createContext<TripContext | null>(null);

const successMessages = {
  POST: "Added",
  PATCH: "Saved",
  DELETE: "Deleted",
} as const;

const SUCCESS_NOTICE_MS = 2800;

export function TripProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<TripData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inFlight, setInFlight] = useState(0);
  const [failed, setFailed] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const noticeId = useRef(0);

  const dismissNotice = useCallback((id: number) => {
    setNotices((current) => current.filter((notice) => notice.id !== id));
  }, []);

  const notify = useCallback(
    (kind: Notice["kind"], message: string) => {
      noticeId.current += 1;
      const id = noticeId.current;
      setNotices((current) => [...current.slice(-3), { id, kind, message }]);
      if (kind === "success") {
        window.setTimeout(() => dismissNotice(id), SUCCESS_NOTICE_MS);
      }
    },
    [dismissNotice],
  );

  const refresh = useCallback(async (options?: RefreshOptions) => {
    const showLoading = options?.showLoading ?? true;

    if (showLoading) {
      setLoading(true);
    }

    try {
      const response = await fetch("/api/data", { cache: "no-store" });
      const payload = await response.json();

      if (!response.ok) throw new Error(payload.error);

      setData(payload);
      setError(null);
      setFailed(false);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load the planner.";
      setError(message);
      setFailed(true);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void refresh({ showLoading: true });
  }, [refresh]);

  const patchLocal: TripContext["patchLocal"] = useCallback(
    (collection, id, changes) => {
      setData((current) => {
        if (!current) return current;

        const items = current[collection] as Record<string, string>[];

        return {
          ...current,
          [collection]: items.map((item) =>
            item.id === id ? { ...item, ...changes } : item,
          ),
        } as TripData;
      });
    },
    [],
  );

  const save: TripContext["save"] = async (
    collection,
    method,
    body,
    options,
  ) => {
    setInFlight((count) => count + 1);

    let ok = true;
    let message = "";

    try {
      const response = await fetch(`/api/${collection}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) throw new Error(payload.error);
    } catch (err) {
      ok = false;
      message =
        err instanceof Error ? err.message : "Unable to save your change.";
    }

    // Re-read the sheet either way: this replaces any optimistic change with
    // the real state, so a failed toggle rolls back.
    await refresh({ showLoading: false });

    if (ok) {
      if (!options?.silent) {
        notify(
          "success",
          collection === "trip"
            ? "Trip settings saved"
            : successMessages[method],
        );
      }
    } else {
      setFailed(true);
      notify("error", message || "Unable to save your change.");
    }

    setInFlight((count) => count - 1);
    return ok;
  };

  const status: SyncStatus =
    loading || inFlight > 0 ? "syncing" : failed ? "error" : "synced";

  return (
    <Context.Provider
      value={{
        data,
        loading,
        error,
        status,
        notices,
        refresh,
        save,
        patchLocal,
        dismissNotice,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useTrip() {
  const context = useContext(Context);
  if (!context) throw new Error("useTrip must be used within TripProvider");
  return context;
}
