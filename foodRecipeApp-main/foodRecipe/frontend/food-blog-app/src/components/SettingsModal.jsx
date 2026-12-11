import { useState } from "react";
import {
  DEFAULT_SETTINGS,
  DIFFICULTY_OPTIONS,
  getSettings,
  getStoredFavourites,
  saveSettings,
  saveStoredFavourites,
} from "../constants";

export default function SettingsModal({ onClose, user, onOpenAuth }) {
  const [form, setForm] = useState(() => getSettings());
  const [favCount, setFavCount] = useState(() => getStoredFavourites().length);
  const [savedNotice, setSavedNotice] = useState("");

  const handleSave = (e) => {
    e.preventDefault();
    saveSettings(form);
    setSavedNotice("Preferences saved.");
    setTimeout(() => {
      onClose();
    }, 450);
  };

  const handleReset = () => {
    const reset = saveSettings(DEFAULT_SETTINGS);
    setForm(reset);
    setSavedNotice("Reset to defaults.");
  };

  const handleClearFavs = () => {
    saveStoredFavourites([]);
    setFavCount(0);
    setSavedNotice("Cleared saved favourites.");
  };

  return (
    <form className="settings-form" onSubmit={handleSave}>
      <h2 className="auth-title">Preferences &amp; Settings</h2>
      <p className="auth-subtitle">
        Customize your recipe browsing defaults and manage saved data.
      </p>

      <div className="field">
        <label htmlFor="pref-sort">Default Recipe Sort</label>
        <select
          id="pref-sort"
          className="input"
          value={form.defaultSort}
          onChange={(e) => setForm((p) => ({ ...p, defaultSort: e.target.value }))}
        >
          <option value="trending">Trending (Top Rated &amp; Popular)</option>
          <option value="rating">Highest Rated</option>
          <option value="fastest">Fastest Cook Time</option>
          <option value="newest">Newest First</option>
        </select>
      </div>

      <div className="field">
        <label htmlFor="pref-difficulty">Default Difficulty Filter</label>
        <select
          id="pref-difficulty"
          className="input"
          value={form.preferredDifficulty}
          onChange={(e) => setForm((p) => ({ ...p, preferredDifficulty: e.target.value }))}
        >
          <option value="all">All Difficulties</option>
          {DIFFICULTY_OPTIONS.map((diff) => (
            <option key={diff} value={diff}>
              {diff} Only
            </option>
          ))}
        </select>
      </div>

      <label className="settings-toggle">
        <input
          type="checkbox"
          checked={form.quickCookOnly}
          onChange={(e) => setForm((p) => ({ ...p, quickCookOnly: e.target.checked }))}
        />
        <span>Show quick recipes only (30 mins or under)</span>
      </label>

      <div className="settings-divider" />

      <div className="settings-row">
        <div>
          <strong>Saved Favorites</strong>
          <p className="settings-muted">{favCount} saved in this browser</p>
        </div>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={handleClearFavs}
          disabled={favCount === 0}
        >
          Clear All
        </button>
      </div>

      <div className="settings-row">
        <div>
          <strong>Account</strong>
          <p className="settings-muted">
            {user?.email ? `Signed in as ${user.email}` : "Not signed in"}
          </p>
        </div>
        {!user?.email ? (
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => {
              onClose();
              onOpenAuth();
            }}
          >
            Login / Sign Up
          </button>
        ) : null}
      </div>

      {savedNotice ? <p className="settings-notice">{savedNotice}</p> : null}

      <div className="form-actions">
        <button type="button" className="btn-secondary" onClick={handleReset}>
          Reset
        </button>
        <button type="submit" className="btn-primary">
          Save Preferences
        </button>
      </div>
    </form>
  );
}
