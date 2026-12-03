import { ar } from '../data/content/ar';
import { en } from '../data/content/en';
import { fr } from '../data/content/fr';
import type { ContentPack, Lang } from '../data/types';
import { useGame } from '../store/useGame';
import { STRINGS, type Strings } from './strings';

export const CONTENT: Record<Lang, ContentPack> = { en, fr, ar };

export const useLang = () => useGame((s) => s.settings.lang);
export const useT = (): Strings => STRINGS[useLang()];
export const useContent = (): ContentPack => CONTENT[useLang()];
export { fmt } from './strings';
