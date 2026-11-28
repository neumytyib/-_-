import React from 'react';
import { Check, Moon, Palette, RotateCcw, Sun, X } from 'lucide-react';
import { CUSTOM_PASTEL_SWATCHES, PALETTE_PRESETS } from '../data/themePresets';
import { ThemeCustomization, ThemeMode } from '../types';

interface ThemeCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  customization: ThemeCustomization;
  onChangeCustomization: (next: ThemeCustomization) => void;
}

export const ThemeCustomizerModal: React.FC<ThemeCustomizerModalProps> = ({
  isOpen,
  onClose,
  theme,
  onChangeTheme,
  customization,
  onChangeCustomization,
}) => {
  if (!isOpen) return null;

  const canvasSwatches =
    theme === 'light'
      ? CUSTOM_PASTEL_SWATCHES.lightCanvases
      : CUSTOM_PASTEL_SWATCHES.darkCanvases;

  const handleSelectCustomAccent = (hex: string) => {
    const basePreset =
      PALETTE_PRESETS.find((p) => p.id === customization.paletteId) ||
      PALETTE_PRESETS[0];
    const currentVars = theme === 'light' ? basePreset.light : basePreset.dark;
    onChangeCustomization({
      paletteId: 'custom',
      customAccent: hex,
      customCanvas: customization.customCanvas || currentVars.bgCanvas,
      customCard: customization.customCard || currentVars.bgCard,
    });
  };

  const handleSelectCustomCanvas = (canvas: string, card?: string) => {
    const basePreset =
      PALETTE_PRESETS.find((p) => p.id === customization.paletteId) ||
      PALETTE_PRESETS[0];
    const currentVars = theme === 'light' ? basePreset.light : basePreset.dark;
    onChangeCustomization({
      paletteId: 'custom',
      customAccent: customization.customAccent || currentVars.accent,
      customCanvas: canvas,
      customCard: card,
    });
  };

  const handleReset = () => {
    onChangeCustomization({ paletteId: 'autumn' });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
    >
      <div className="animate-ui-enter relative flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-card)] shadow-2xl dark:shadow-[0_24px_56px_rgba(0,0,0,0.75)]">
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between border-b border-[var(--border-hairline)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--tag-bg)] text-[var(--tag-text)]">
              <Palette className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="customizer-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                Налаштування кольорів
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                М’які пастельні й нейтральні палітри для комфортного читання
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити налаштування кольорів"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="relative z-10 overflow-y-auto px-6 py-5 space-y-6">
          {/* Light / Dark Mode Switch */}
          <div>
            <div className="text-xs font-semibold text-[var(--text-primary)] mb-2.5">
              Режим освітлення
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Світла тема</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Темна тема</span>
              </button>
            </div>
          </div>

          {/* Preset Palettes */}
          <div>
            <div className="text-xs font-semibold text-[var(--text-primary)] mb-2.5">
              Готові пастельні та нейтральні палітри
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PALETTE_PRESETS.map((preset) => {
                const vars = theme === 'light' ? preset.light : preset.dark;
                const active = customization.paletteId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeCustomization({ paletteId: preset.id })}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm dark:hover:shadow-[0_6px_18px_rgba(0,0,0,0.45)] cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--tag-bg)]/55'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent)]/80'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {preset.name}
                        </span>
                        {active && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)] animate-icon-pop" />
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] truncate">
                        {preset.description}
                      </div>
                    </div>

                    {/* Swatch Dots */}
                    <div className="flex items-center -space-x-1 shrink-0">
                      <span
                        className="h-5 w-5 rounded-full border border-black/15 dark:border-white/25"
                        style={{ backgroundColor: vars.bgCanvas }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-black/15 dark:border-white/25"
                        style={{ backgroundColor: vars.bgCard }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-black/15 dark:border-white/25"
                        style={{ backgroundColor: vars.tagBg }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-black/15 dark:border-white/25"
                        style={{ backgroundColor: vars.accent }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Pastel / Neutral Color Controls */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Власне налаштування кольорів
              </div>
              {customization.paletteId === 'custom' && (
                <span className="rounded-md bg-[var(--tag-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--tag-text)]">
                  Власна палітра
                </span>
              )}
            </div>

            {/* Custom Accent */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[var(--text-secondary)]">
                  Акцентний колір (кнопки й посилання)
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent)] cursor-pointer">
                  <span>Обрати вручну</span>
                  <input
                    type="color"
                    value={customization.customAccent || '#A64B22'}
                    onChange={(e) => handleSelectCustomAccent(e.target.value)}
                    className="h-5 w-6 rounded border-0 bg-transparent p-0 cursor-pointer"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {CUSTOM_PASTEL_SWATCHES.accents.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => handleSelectCustomAccent(swatch.hex)}
                    title={swatch.label}
                    className={`h-7 w-7 rounded-full border transition-transform cursor-pointer ${
                      customization.paletteId === 'custom' &&
                      customization.customAccent === swatch.hex
                        ? 'scale-110 ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-canvas)] border-transparent'
                        : 'border-black/15 dark:border-white/25 hover:scale-110'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Custom Canvas */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[var(--text-secondary)]">
                  Відтінок тла та карток
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent)] cursor-pointer">
                  <span>Обрати вручну</span>
                  <input
                    type="color"
                    value={
                      customization.customCanvas ||
                      (theme === 'light' ? '#FBF7F1' : '#110D0A')
                    }
                    onChange={(e) => handleSelectCustomCanvas(e.target.value)}
                    className="h-5 w-6 rounded border-0 bg-transparent p-0 cursor-pointer"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canvasSwatches.map((swatch) => (
                  <button
                    key={swatch.canvas}
                    type="button"
                    onClick={() =>
                      handleSelectCustomCanvas(swatch.canvas, swatch.card)
                    }
                    title={swatch.label}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all hover:-translate-y-0.5 cursor-pointer ${
                      customization.paletteId === 'custom' &&
                      customization.customCanvas === swatch.canvas
                        ? 'border-[var(--accent)] bg-[var(--tag-bg)] text-[var(--tag-text)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]/60'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/25 shrink-0"
                      style={{ backgroundColor: swatch.canvas }}
                    />
                    <span>{swatch.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/60 px-6 py-3.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Скинути</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
};
