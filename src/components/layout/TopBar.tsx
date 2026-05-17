import { RealToggle } from "../inputs/RealToggle";
import { COUNTRIES, getCountry } from "../../lib/countries";
import { useAppStore } from "../../store/useAppStore";

export function TopBar() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const reset = useAppStore((s) => s.reset);
  const countryId = useAppStore((s) => s.countryId);
  const setCountry = useAppStore((s) => s.setCountry);
  const country = getCountry(countryId);

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="brand">
          <div className="brand-mark" aria-hidden>
            💰
          </div>
          <div>
            <div className="brand-title">Pension Calculator</div>
            <div className="brand-sub">
              {country.name} · personal retirement projection
            </div>
          </div>
        </div>
        <div className="topbar-actions">
          <label className="country-picker" aria-label="Country">
            <select
              value={countryId}
              onChange={(e) => setCountry(e.target.value)}
            >
              {COUNTRIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag ? `${c.flag} ` : ""}
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <RealToggle />
          <button type="button" className="btn ghost" onClick={reset}>
            Reset
          </button>
        </div>
      </div>
      <nav className="tab-bar" aria-label="Main views">
        <button
          type="button"
          className={`tab ${activeTab === "dashboard" ? "active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
        >
          Dashboard
        </button>
        <button
          type="button"
          className={`tab ${activeTab === "visuals" ? "active" : ""}`}
          onClick={() => setActiveTab("visuals")}
        >
          Visuals
        </button>
        <button
          type="button"
          className={`tab ${activeTab === "assumptions" ? "active" : ""}`}
          onClick={() => setActiveTab("assumptions")}
        >
          Assumptions
        </button>
        <button
          type="button"
          className={`tab ${activeTab === "faq" ? "active" : ""}`}
          onClick={() => setActiveTab("faq")}
        >
          FAQ
        </button>
      </nav>
    </header>
  );
}
