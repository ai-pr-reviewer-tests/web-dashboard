import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { settingsApi } from '../api/endpoints';
import type { AppSettings } from '../types';

const TIMEZONE_OPTIONS = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
];

export function Settings() {
  const { data: settings, isLoading, error } = useApi<AppSettings>(
    () => settingsApi.get(),
    []
  );

  const [formData, setFormData] = useState<AppSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings]);

  const handleSave = async () => {
    if (!formData) return;

    setIsSaving(true);
    setSaveMessage(null);
    try {
      await settingsApi.update(formData);
      setSaveMessage('Settings saved successfully');
    } catch {
      setSaveMessage('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || !formData) {
    return <div className="text-center py-8 text-gray-500">Loading settings...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Failed to load settings: {error.message}</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="space-y-8">
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Appearance</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Theme</label>
              <select
                value={formData.theme}
                onChange={(e) =>
                  setFormData({ ...formData, theme: e.target.value as AppSettings['theme'] })
                }
                className="border rounded-lg px-3 py-2 w-full"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Timezone</label>
              <select
                value={formData.timezone}
                onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                className="border rounded-lg px-3 py-2 w-full"
              >
                {TIMEZONE_OPTIONS.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Notifications</h2>
          <div className="space-y-3">
            {(['email', 'push', 'sms'] as const).map((channel) => (
              <label key={channel} className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={formData.notifications[channel]}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      notifications: {
                        ...formData.notifications,
                        [channel]: e.target.checked,
                      },
                    })
                  }
                  className="rounded"
                />
                <span className="text-sm capitalize">{channel} notifications</span>
              </label>
            ))}
          </div>
        </section>

        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Display</h2>
          <div className="space-y-4">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={formData.display.compactMode}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    display: { ...formData.display, compactMode: e.target.checked },
                  })
                }
                className="rounded"
              />
              <span className="text-sm">Compact mode</span>
            </label>
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={formData.display.showAvatars}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    display: { ...formData.display, showAvatars: e.target.checked },
                  })
                }
                className="rounded"
              />
              <span className="text-sm">Show avatars</span>
            </label>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Items per page
              </label>
              <select
                value={formData.display.itemsPerPage}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    display: { ...formData.display, itemsPerPage: Number(e.target.value) },
                  })
                }
                className="border rounded-lg px-3 py-2"
              >
                {[10, 20, 50, 100].map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <div className="flex items-center gap-4">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
          {saveMessage && (
            <p className={`text-sm ${saveMessage.includes('success') ? 'text-green-600' : 'text-red-600'}`}>
              {saveMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
