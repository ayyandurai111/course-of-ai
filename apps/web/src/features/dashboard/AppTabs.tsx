import BrandIcon from "../../components/BrandIcon";
import { CODING_APPS } from "../../components/aiLogos";
import type { Tab } from "./connectSnippets";

export default function AppTabs({
  tab,
  onChange,
}: {
  tab: Tab;
  onChange: (t: Tab) => void;
}) {
  return (
    <div className="tabs app-tabs" role="tablist" aria-label="Your AI app">
      {CODING_APPS.map((a) => (
        <button
          key={a.id}
          type="button"
          role="tab"
          aria-selected={tab === a.id}
          className={tab === a.id ? "on" : ""}
          onClick={() => onChange(a.id)}
        >
          <span className="app-icons">
            <BrandIcon icon={a.icon} />
          </span>
          {a.label}
        </button>
      ))}
    </div>
  );
}
