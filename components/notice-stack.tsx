"use client";

import { useTrip } from "./trip-provider";

export function NoticeStack() {
  const { notices, dismissNotice } = useTrip();

  if (notices.length === 0) return null;

  return (
    <div className="notice-stack" aria-live="polite">
      {notices.map((notice) => (
        <div
          key={notice.id}
          className={`notice notice-${notice.kind}`}
          role={notice.kind === "error" ? "alert" : "status"}
        >
          <span className="notice-icon" aria-hidden="true">
            {notice.kind === "error" ? "!" : "✓"}
          </span>

          <p>{notice.message}</p>

          <button
            type="button"
            className="notice-close"
            aria-label="Dismiss"
            onClick={() => dismissNotice(notice.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
