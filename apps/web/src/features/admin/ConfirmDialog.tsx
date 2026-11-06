import { useRef } from "react";
import { useDialog } from "./useDialog";
import Icon from "../../components/Icon";

// "Are you sure?" box for changes that affect a learner or the public site.
export default function ConfirmDialog(props: {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDialog(ref, props.onCancel);
  return (
    <div
      className="overlay overlay-center"
      onMouseDown={(e) => e.target === e.currentTarget && props.onCancel()}
    >
      <div
        className="confirm card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-text"
        tabIndex={-1}
        ref={ref}
      >
        <h2 id="confirm-title">{props.title}</h2>
        <p id="confirm-text">{props.message}</p>
        <div className="actions">
          <button
            className="secondary"
            onClick={props.onCancel}
            disabled={props.busy}
          >
            <Icon name="x" />
            Cancel
          </button>
          <button
            className={props.danger ? "danger" : "primary"}
            onClick={props.onConfirm}
            disabled={props.busy}
          >
            {props.busy ? "Saving…" : props.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
