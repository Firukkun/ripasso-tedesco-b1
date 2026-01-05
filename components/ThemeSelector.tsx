
import React from 'react';
import { THEMES } from '../constants';

interface ThemeSelectorProps {
  onThemeSelect: (theme: string) => void;
  disabled: boolean;
}

const ThemeSelector: React.FC<ThemeSelectorProps> = ({ onThemeSelect, disabled }) => {
  return (
    <div className="w-full max-w-sm mx-auto">
      <label htmlFor="theme-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
        1. Scegli un tema per fare pratica
      </label>
      <select
        id="theme-select"
        disabled={disabled}
        onChange={(e) => onThemeSelect(e.target.value)}
        defaultValue=""
        className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 dark:border-gray-600 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 disabled:opacity-50"
      >
        <option value="" disabled>Seleziona un tema...</option>
        {THEMES.map((theme) => (
          <option key={theme} value={theme}>
            {theme}
          </option>
        ))}
      </select>
    </div>
  );
};

export default ThemeSelector;
