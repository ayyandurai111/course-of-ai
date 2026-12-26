import { useState } from "react";
import Icon from "./Icon";

// `prose` is for sentences (a prompt to copy), which should wrap between words; addresses and commands may break anywhere.
export default function CopyBox({
  text,
  prose = false,
}: {
  text: string;
  prose?: boolean;
}) {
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
    <div className={prose ? "copybox prose" : "copybox"}>
      <pre>{text}</pre>
      <button className="small-btn" onClick={copy}>
        <Icon name={copied ? "check" : "copy"} />
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
