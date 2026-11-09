import { AdminSkeleton } from "../../components/Skeleton";
import type { AdminSkeletonKind } from "../../components/Skeleton";
import Icon from "../../components/Icon";

// Loading, error, empty and result messages shared by the admin tabs.
export function Loading({ kind = "overview" }: { kind?: AdminSkeletonKind }) {
  return <AdminSkeleton kind={kind} />;
}

export function ErrorBox({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="admin-state" role="alert">
      <p className="error">{message}</p>
      {onRetry && (
        <button className="small-btn" onClick={onRetry}>
          <Icon name="refresh" />
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="admin-empty muted">{children}</p>;
}

// A short result message. Errors are announced at once; success messages politely.
export type Message = { kind: "ok" | "err"; text: string } | null;
export function Notice({ message }: { message: Message }) {
  if (!message) return null;
  return (
    <p
      className={`notice ${message.kind}`}
      role={message.kind === "err" ? "alert" : "status"}
    >
      {message.text}
    </p>
  );
}
