"use client";

import { useEffect } from "react";
import { Settings as SettingsIcon, RefreshCw, Volume2 } from "lucide-react";
import { useSettings } from "../../hooks/use-settings";

export default function SettingsPage() {
  const { settings, loadSettings, saveSettings } = useSettings();

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleToggle = (key: keyof typeof settings) => {
    saveSettings({ [key]: !settings[key] });
  };

  const handleInputChange = (
    key: keyof typeof settings,
    value: string | number,
  ) => {
    saveSettings({ [key]: value });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
          <SettingsIcon className="text-blue-500" /> Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Configure your RepoPilot preferences. Changes are saved locally and
          synced.
        </p>
      </div>

      {/* Settings Section */}
      <div className="space-y-4">
        {/* Scan Directory */}
        <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-6 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Scan Directory</h2>
            <p className="mt-1 text-xs text-zinc-500">
              The root directory to scan for Git repositories.
            </p>
          </div>
          <input
            type="text"
            value={settings.scanDirectory}
            onChange={(e) => handleInputChange("scanDirectory", e.target.value)}
            placeholder="/home/user/projects"
            className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 text-sm text-zinc-300 placeholder-zinc-600 outline-none transition-colors focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20"
          />
        </div>

        {/* Commit Prefix */}
        <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-6 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Default Commit Prefix
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Prepend this prefix to all new AI generated commit messages (e.g.
              &quot;[RepoPilot]&quot;).
            </p>
          </div>
          <input
            type="text"
            value={settings.commitPrefix}
            onChange={(e) => handleInputChange("commitPrefix", e.target.value)}
            placeholder="e.g. [RepoPilot] "
            className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 text-sm text-zinc-300 placeholder-zinc-600 outline-none transition-colors focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20"
          />
        </div>

        {/* Sync Interval */}
        <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-6 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <RefreshCw size={16} className="text-zinc-400" /> Background Sync
              Interval
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Frequency in minutes to scan for repository updates and branch
              shifts.
            </p>
          </div>
          <select
            value={settings.syncIntervalMinutes}
            onChange={(e) =>
              handleInputChange("syncIntervalMinutes", Number(e.target.value))
            }
            className="h-9 w-full rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 text-sm text-zinc-300 outline-none transition-colors focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20"
          >
            <option value={1}>Every 1 minute</option>
            <option value={5}>Every 5 minutes</option>
            <option value={15}>Every 15 minutes</option>
            <option value={30}>Every 30 minutes</option>
            <option value={60}>Every hour</option>
          </select>
        </div>

        {/* Auto Commit */}
        <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Auto Commit</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Automatically generate commit messages using AI.
              </p>
            </div>
            <button
              onClick={() => handleToggle("autoCommit")}
              className={`h-6 w-11 rounded-full p-0.5 transition-colors relative flex items-center ${
                settings.autoCommit
                  ? "bg-blue-600"
                  : "bg-zinc-700 hover:bg-zinc-600"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white transition-transform duration-200 ${
                  settings.autoCommit ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* AI Suggestions */}
        <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                AI Explanations
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Show detailed AI explanations of code diffs in repository
                reviews.
              </p>
            </div>
            <button
              onClick={() => handleToggle("aiSuggestions")}
              className={`h-6 w-11 rounded-full p-0.5 transition-colors relative flex items-center ${
                settings.aiSuggestions
                  ? "bg-blue-600"
                  : "bg-zinc-700 hover:bg-zinc-600"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white transition-transform duration-200 ${
                  settings.aiSuggestions ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Notifications */}
        <div className="rounded-2xl border border-zinc-800/60 bg-zinc-900/50 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Volume2 size={16} className="text-zinc-400" /> Notifications
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Get notified about new commits, conflicts, and sync status.
              </p>
            </div>
            <button
              onClick={() => handleToggle("notifications")}
              className={`h-6 w-11 rounded-full p-0.5 transition-colors relative flex items-center ${
                settings.notifications
                  ? "bg-blue-600"
                  : "bg-zinc-700 hover:bg-zinc-600"
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white transition-transform duration-200 ${
                  settings.notifications ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
