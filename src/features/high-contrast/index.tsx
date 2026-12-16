import type { ReadForAllFeature, FeaturePopupProps } from '../../types/features';

type Preset = 'black-on-white' | 'white-on-black' | 'yellow-on-black' | 'soft-cream-tint';
interface ContrastConfig {
  enabled: boolean;
  preset: Preset;
  [key: string]: unknown;
}

const presets: Record<Preset, { label: string; background: string; foreground: string; link: string }> = {
  'black-on-white': { label: 'Black on White', background: '#ffffff', foreground: '#000000', link: '#0000aa' },
  'white-on-black': { label: 'White on Black', background: '#000000', foreground: '#ffffff', link: '#ffff00' },
  'yellow-on-black': { label: 'Yellow on Black', background: '#000000', foreground: '#ffff00', link: '#ffffff' },
  'soft-cream-tint': { label: 'Soft Cream Tint', background: '#fff8e7', foreground: '#1b1b1b', link: '#003366' },
};
const styleId = 'readforall-high-contrast-style';

function normalizeConfig(raw: Partial<ContrastConfig> | undefined): ContrastConfig {
  const preset = raw?.preset;
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : false,
    preset: typeof preset === 'string' && Object.hasOwn(presets, preset) ? preset as Preset : 'black-on-white',
  };
}

function cssFor(preset: Preset, scope: string): string {
  const { background, foreground, link } = presets[preset];
  return `
${scope} { background: ${background} !important; color: ${foreground} !important; }
${scope} :is(main, article, section, p, h1, h2, h3, h4, h5, h6, li, button, input, textarea, select) { background-color: ${background} !important; color: ${foreground} !important; }
${scope} a { color: ${link} !important; }
${scope} :focus-visible { outline: 3px solid ${link} !important; outline-offset: 2px !important; }
`;
}

function applyOnPage(active: boolean, config: ContrastConfig): void {
  document.getElementById(styleId)?.remove();
  if (!active) return;
  const style = document.createElement('style');
  style.id = styleId;
  // Text controls are targeted explicitly; media and extension overlays are untouched.
  style.textContent = cssFor(config.preset, 'html:not(#readforall-reader-host) body');
  document.head.appendChild(style);
}

function cleanupOnPage(): void {
  document.getElementById(styleId)?.remove();
}

function PopupControls({ config, onChange }: FeaturePopupProps<ContrastConfig>) {
  return (
    <label style={{ display: 'block', fontSize: 12 }}>
      Contrast preset
      <select aria-label="Contrast preset" value={config.preset} onChange={(event) => onChange({ preset: event.target.value as Preset })}>
        {Object.entries(presets).map(([value, palette]) => <option key={value} value={value}>{palette.label}</option>)}
      </select>
    </label>
  );
}

const highContrast: ReadForAllFeature<ContrastConfig> = {
  id: 'high-contrast',
  name: 'High Contrast',
  description: 'Choose an accessible high-contrast reading palette.',
  defaultConfig: { enabled: false, preset: 'black-on-white' },
  normalizeConfig,
  applyOnPage,
  cleanupOnPage,
  PopupControls,
  ReaderHeaderSlot({ config }) {
    return <style>{cssFor(config.preset, '.rfa-reader-backdrop')}</style>;
  },
};

export { normalizeConfig, presets };
export default highContrast;
