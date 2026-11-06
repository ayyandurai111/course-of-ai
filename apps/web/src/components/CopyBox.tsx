import { useState } from "react";
import Icon from "./Icon";

export default function CopyBox({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* the text is selectable, so the person can copy by hand */
    }
  }
  return (
    <div className="copybox">
      <pre>{text}</pre>
      <button className="small-btn" onClick={copy}>
        <Icon name={copied ? "check" : "copy"} />
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
