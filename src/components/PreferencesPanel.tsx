import React from 'react';
import { useUserPreferences, UserPreferences } from '../hooks/useUserPreferences';

interface SelectFieldProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

function SelectField({ label, value, options, onChange }: SelectFieldProps) {
  return (
    <div className="flex items-center justify-between py-3">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border rounded-lg px-3 py-1.5 text-sm min-w-[160px]"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface ToggleFieldProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleField({ label, description, checked, onChange }: ToggleFieldProps) {
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <p className="text-sm font-medium text-gray-700">{label}</p>
        {description && (
          <p className="text-xs text-gray-500 mt-0.5">{description}</p>
        )}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          checked ? 'bg-blue-600' : 'bg-gray-300'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export function PreferencesPanel() {
  const { preferences, updatePreference, resetPreferences, isSyncing } =
    useUserPreferences();

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-900">Preferences</h2>
        {isSyncing && (
          <span className="text-xs text-gray-400">Syncing...</span>
        )}
      </div>

      <div className="space-y-6">
        <section className="bg-white rounded-lg shadow p-4">
          <h3 className="font-medium text-gray-900 mb-2">Appearance</h3>
          <div className="divide-y">
            <SelectField
              label="Theme"
              value={preferences.theme}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'System' },
              ]}
              onChange={(v) =>
                updatePreference('theme', v as UserPreferences['theme'])
              }
            />
            <SelectField
              label="Table Density"
              value={preferences.tableDensity}
              options={[
                { value: 'compact', label: 'Compact' },
                { value: 'normal', label: 'Normal' },
                { value: 'comfortable', label: 'Comfortable' },
              ]}
              onChange={(v) =>
                updatePreference(
                  'tableDensity',
                  v as UserPreferences['tableDensity']
                )
              }
            />
            <ToggleField
              label="Collapse Sidebar"
              description="Start with the sidebar collapsed by default"
              checked={preferences.sidebarCollapsed}
              onChange={(v) => updatePreference('sidebarCollapsed', v)}
            />
          </div>
        </section>

        <section className="bg-white rounded-lg shadow p-4">
          <h3 className="font-medium text-gray-900 mb-2">Data Display</h3>
          <div className="divide-y">
            <SelectField
              label="Items Per Page"
              value={String(preferences.pageSize)}
              options={[
                { value: '10', label: '10 items' },
                { value: '20', label: '20 items' },
                { value: '50', label: '50 items' },
                { value: '100', label: '100 items' },
              ]}
              onChange={(v) => updatePreference('pageSize', parseInt(v, 10))}
            />
            <SelectField
              label="Date Format"
              value={preferences.dateFormat}
              options={[
                { value: 'MMM dd, yyyy', label: 'Jan 01, 2025' },
                { value: 'dd/MM/yyyy', label: '01/01/2025' },
                { value: 'yyyy-MM-dd', label: '2025-01-01' },
                { value: 'MM/dd/yyyy', label: '01/01/2025' },
              ]}
              onChange={(v) => updatePreference('dateFormat', v)}
            />
            <SelectField
              label="Currency"
              value={preferences.currency}
              options={[
                { value: 'USD', label: 'US Dollar ($)' },
                { value: 'EUR', label: 'Euro (\u20AC)' },
                { value: 'GBP', label: 'British Pound (\u00A3)' },
                { value: 'JPY', label: 'Japanese Yen (\u00A5)' },
              ]}
              onChange={(v) => updatePreference('currency', v)}
            />
          </div>
        </section>

        <section className="bg-white rounded-lg shadow p-4">
          <h3 className="font-medium text-gray-900 mb-2">Dashboard</h3>
          <div className="divide-y">
            <SelectField
              label="Default View"
              value={preferences.defaultDashboardView}
              options={[
                { value: 'overview', label: 'Overview' },
                { value: 'analytics', label: 'Analytics' },
                { value: 'reports', label: 'Reports' },
              ]}
              onChange={(v) =>
                updatePreference(
                  'defaultDashboardView',
                  v as UserPreferences['defaultDashboardView']
                )
              }
            />
            <ToggleField
              label="Welcome Banner"
              description="Show welcome banner on the dashboard"
              checked={preferences.showWelcomeBanner}
              onChange={(v) => updatePreference('showWelcomeBanner', v)}
            />
          </div>
        </section>

        <div className="flex justify-end gap-3">
          <button
            onClick={resetPreferences}
            className="px-4 py-2 text-sm text-gray-600 border rounded-lg hover:bg-gray-50"
          >
            Reset to Defaults
          </button>
        </div>
      </div>
    </div>
  );
}
