import { clearLabelCache } from './exhibits/label';
import { useGame } from './store/useGame';
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-300.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/noto-kufi-arabic/arabic-400.css';
import '@fontsource/noto-kufi-arabic/arabic-600.css';

const LATIN = [
  ['600 32px Cinzel', 'CHRONOS 2046'],
  ['300 16px Inter', 'Éé œ'],
  ['500 16px Inter', 'Éé œ'],
  ['500 16px "JetBrains Mono"', 'ABC 123'],
];
const ARABIC = [
  ['400 16px "Noto Kufi Arabic"', 'متحف الإنسانية'],
  ['600 32px "Noto Kufi Arabic"', 'متحف الإنسانية'],
];

const load = (faces: string[][]) => Promise.all(faces.map(([f, sample]) => document.fonts?.load(f, sample).catch(() => []) ?? []));

export const loadFonts = (arabic: boolean) => load(arabic ? [...LATIN, ...ARABIC] : LATIN);

export async function loadArabic() {
  await load(ARABIC);
  clearLabelCache();
  useGame.getState().bumpFonts();
}
