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

const FACES = ['600 32px Cinzel', '400 16px Inter', '500 16px Inter', '500 16px "JetBrains Mono"', '400 16px "Noto Kufi Arabic"', '600 32px "Noto Kufi Arabic"'];
const SAMPLE: Record<string, string> = { Cinzel: 'CHRONOS 2046', Inter: 'Éé œ', '"JetBrains Mono"': 'ABC 123', '"Noto Kufi Arabic"': 'متحف الإنسانية' };

export function loadFonts(): Promise<unknown> {
  if (!document.fonts) return Promise.resolve();
  return Promise.all(
    FACES.map((f) => {
      const family = f.slice(f.indexOf('px ') + 3);
      return document.fonts.load(f, SAMPLE[family]).catch(() => []);
    }),
  );
}
