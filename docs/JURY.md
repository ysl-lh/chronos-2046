# CHRONOS 2046 — Dossier du jury · ملف لجنة التحكيم

Live: https://chronos-2046.vercel.app · Code: https://github.com/ysl-lh/chronos-2046

**Jury demo mode:** open `https://chronos-2046.vercel.app/?jury` (or the « Démo jury » button on the welcome screen). A floating panel gives one-click access to every key moment of the museum and, in its last row, to the adventure in 2006, 2026 or 2046. Saved progress is **never modified**: the demo runs on a temporary, empty progress and the real save is restored when leaving the mode (unit-tested in `tests/unit/store.test.ts`, e2e-tested in `museum.spec.ts`).

**Navigation temporelle · التنقل الزمني:** une barre « 2006 · 2026 · 2046 · Musée » est visible dans l’aventure et dans le musée ; elle change seulement la scène affichée, la mémoire de NOVA et la progression sont conservées. — شريط «2006 · 2026 · 2046 · المتحف» ظاهر في المغامرة وفي المتحف؛ يغيّر المشهد فقط وتبقى الذاكرة والتقدّم محفوظين.

**Aventure *Le Futur oublié* (≈ 10 min) :** chambre 2026 → le prompt aspire le visiteur dans l’écran de l’IA → tunnel temporel de 10 s → ville de 2046 (NOVA, 3 réussites fictives : SAHEL-AQUA, robots, bio-impression) → mémoire de NOVA qui s’efface → 5 labos interactifs 2006–2026 (Grande Muraille verte, CRISPR, Transformer, solaire, AlphaFold) dont chacun ancre la réussite de 2046 qu’il a inspirée → aube, engagement, musée.

---

## 1. Présentation en 3 minutes (français)

**0:00 – Accroche (20 s).** « Imaginez : vous êtes en 2026, une IA inconnue vous projette en 2046, au Musée de l’Humanité. Votre mémoire s’efface. Pour la retrouver, il faut redécouvrir ce que l’humanité a accompli. » *(Écran d’accueil — la langue par défaut est le français ; montrer le sélecteur Français / العربية / English.)*

**0:20 – Trois façons de visiter (20 s).** « Un visiteur n’a pas besoin d’apprendre à jouer. Visite guidée recommandée, exploration libre, ou Musée accessible en HTML pur, sans WebGL. Le contenu est identique et la progression partagée. » *(Cliquer sur « Visite guidée ».)*

**0:40 – Visite guidée & navigation au clic (40 s).** « Un clic ou un toucher suffit : la caméra vous emmène, en contournant les obstacles. Boutons Hall, Plan, Précédent, Suivant toujours visibles ; le clavier et la souris style FPS restent une option avancée. » *(Faire *Suivant* deux fois ; ouvrir « En savoir plus » ; montrer « L’essentiel » puis « Aller plus loin », sources vérifiées.)*

**1:20 – Histoire réelle vs futur fictif (30 s).** « 28 œuvres : 20 historiques 2007–2026, sourcées ; 8 scénarios 2031–2046 clairement étiquetés *fictifs*. » *(Mode jury : « Œuvre fictive » → SAHEL-AQUA ; manipuler le simulateur : panneaux solaires → litres d’eau → personnes servies, hypothèses affichées.)*

**1:50 – Le temps presse (20 s).** « Comme le dit le sujet, les souvenirs du futur s’effacent : tant qu’on n’a rien découvert, la jauge *Mémoire du futur* est vide et les œuvres fictives sont brouillées, sur des socles fantômes. Seules les découvertes les retiennent : chaque réussite réelle retrouvée ancre les œuvres qu’elle a inspirées, dans le musée comme dans la mémoire de NOVA — comprendre le passé pour retenir l’avenir. » *(Jury : « Effacement des souvenirs », puis ouvrir l’œuvre : bloc « Souvenir instable ».)*

**2:10 – Arabe & accessibilité (30 s).** « Passage à l’arabe en direct : interface en miroir, typographie arabe, panneaux 3D en arabe. Clavier, lecteurs d’écran, mouvements réduits, contraste. » *(Basculer FR → AR ; ouvrir le Musée accessible.)*

**2:40 – Final (20 s).** « Le portail final : 2046 → 2026. Et un appel aux Nuitudiants : chaque visiteur écrit *son* œuvre pour 2046, exposée dans le hall à côté de la plaque de la 20ᵉ édition. » *(Jury : « Portail final », puis « Votre œuvre pour 2046 ».)*

---

## 2. العرض في 3 دقائق (العربية)

**0:00 – المدخل (20 ث).** «تخيّلوا: أنتم في عام 2026، وذكاء مجهول ينقلكم إلى عام 2046، إلى متحف الإنسانية. وذاكرتكم تتلاشى. لاستعادتها عليكم أن تعيدوا اكتشاف ما أنجزته البشرية.» *(شاشة الترحيب — يمكن التبديل بين Français / العربية / English.)*

**0:20 – ثلاث طرق للزيارة (20 ث).** «لا يحتاج الزائر إلى تعلّم أي أزرار: جولة إرشادية موصى بها، أو استكشاف حر، أو متحف ميسَّر بصفحات HTML دون ثلاثي الأبعاد. المحتوى نفسه والتقدّم مشترك.» *(اضغطوا «جولة إرشادية».)*

**0:40 – التنقل بالنقر (40 ث).** «نقرة أو لمسة تكفي: تنتقل الكاميرا بكم متفادية العوائق. أزرار البهو والخريطة والسابق والتالي ظاهرة دائمًا، أما لوحة المفاتيح والفأرة فخيار متقدّم.» *(«التالي» مرتين؛ «اعرف المزيد»؛ «الفكرة الأساسية» ثم «تعمّق أكثر» والمصادر.)*

**1:20 – الواقع مقابل الخيال (30 ث).** «28 عملًا: 20 عملًا تاريخيًا موثّقًا بمصادر (2007–2026)، و8 سيناريوهات مستقبلية (2031–2046) موسومة بوضوح بأنها خيالية.» *(وضع اللجنة: «عمل خيالي» ← ساحل-أكوا؛ جرّبوا المحاكي: ألواح شمسية ← لترات الماء ← عدد المستفيدين، والافتراضات معلنة.)*

**1:50 – الوقت يداهمنا (20 ث).** «كما يقول الموضوع، ذكريات المستقبل تتلاشى: مؤشر *ذاكرة المستقبل* ينخفض والأعمال الخيالية تتشوّش. ولترسيخها يجب اكتشاف الإنجازات الحقيقية التي انبثقت منها — نفهم الماضي لنحفظ المستقبل.» *(وضع اللجنة: «تلاشي الذكريات».)*

**2:10 – العربية وإتاحة الوصول (30 ث).** «تبديل فوري إلى العربية: واجهة معكوسة، خط عربي، ولافتات ثلاثية الأبعاد بالعربية. ولوحة المفاتيح وقارئات الشاشة وتقليل الحركة والتباين.» *(بدّلوا FR ← AR، ثم افتحوا المتحف الميسَّر.)*

**2:40 – الخاتمة (20 ث).** «البوابة الأخيرة: من 2046 إلى 2026. ونداء إلى المشاركين: يكتب كل زائر *عمله* لعام 2046، فيُعرض في البهو بجانب لوحة الدورة العشرين.» *(وضع اللجنة: «البوابة النهائية».)*

---

## 3. Innovation in one paragraph
A museum that **needs no 3D model file**: every mesh, material and texture of the museum and of the adventure's scenes is generated in code (28 procedural exhibit models, GLSL portal and hologram shaders, canvas-generated textures and signage in French, Arabic and English). The visitor navigates by **point-and-click pathfinding** (grid BFS + line-of-sight smoothing), so children, older adults and non-gamers never face WASD or pointer-lock. The **same content** is available as a 3D museum and as an accessible HTML museum with shared progress.

## 4. Technical architecture
- **Static frontend** (Vite 6, React 18, TypeScript strict) deployed on Vercel; no backend, no keys, no personal data. Progress and settings live in `localStorage`.
- **3D**: three.js + React Three Fiber; shared geometry/material caches; per-wing atmosphere; distance culling; adaptive quality (`PerformanceMonitor`, Auto/Low/Medium/High); WebGL context-loss overlay with a fallback to the accessible museum.
- **State**: Zustand store (`useGame`) + pure, unit-tested progress logic; the player position is a mutable module (`player`) so the HUD never re-renders per frame.
- **Navigation**: `src/player/navigation.ts` (BFS over a 0.5 m grid built from the same collision functions as walking; every exhibit, terminal and the portal are proven reachable in `tests/unit/navigation.test.ts`).
- **i18n**: typed string tables for EN / FR / AR with a key-parity test; FR is the default; RTL for Arabic (logical CSS properties, Noto Kufi Arabic, canvas `direction = 'rtl'`); fonts self-hosted through `@fontsource` (no third-party request).
- **Tests**: Vitest (unit), Playwright (desktop + Pixel 7, FR/AR), run in CI-less local flow and against production.

## 5. Educational and social impact
- Essential idea first, depth on demand; every historical exhibit links to verifiable sources; every future exhibit is labelled fictional and shows which real science it is *inspired by* and what it *leads to*.
- Humanity-centred themes: health (CRISPR, mRNA, AlphaFold), energy and environment (Great Green Wall, solar, lithium-ion, **SAHEL-AQUA** solar desalination), technology, space.
- The SAHEL-AQUA simulator is an illustrative estimate; its assumptions (80 % efficiency, 1.5 kWh/m³, 20 L per person per day) are displayed next to the result.
- Accessibility and educational content are never gated behind gameplay: memories and the portal are optional progression.

## 6. How the project meets the official brief (Nuit de l’Info 2026 — « la 20ème édition »)
| Sentence of the brief | Where |
|---|---|
| « créer votre musée des réussites de l’Humanité » | 3D museum (lobby + 4 themed wings, 28 exhibits) and an identical accessible HTML museum |
| « Que s’est-il passé entre 2006 et 2046 ? » | 20 sourced historical exhibits 2007–2026, 8 labelled fictional scenarios 2031–2046, split timeline, time navigation bar 2006 · 2026 · 2046 · Museum |
| « en saisissant n’importe quoi dans le prompt d’une obscure IA, vous vous êtes retrouvé projeté vingt ans dans le futur » | Adventure *Le Futur oublié*: prompt in a 2026 bedroom, pulled into the AI's screen, 10 s time tunnel, 2046 city with NOVA, return to 2026 |
| « Visites guidées » | 12-stop guided tour with click-to-travel camera |
| « salles thématiques » | Health, Energy & environment, Technology, Space wings |
| « expositions permanentes ou éphémères » | Permanent wings + *Exposition éphémère de cette nuit*: a lobby plaque that features a different exhibit every day (`ephemeralExhibit`) |
| « vos souvenirs du futur commencent déjà à s’effacer. Le temps presse. » | *Mémoire du futur*: no timer: unanchored fictional exhibits stand on ghost pedestals (wireframe hologram, static veil, scrambled 3D label) and the HUD gauge follows discoveries only. Recovering the real exhibits they are `inspiredBy` anchors them; the same measure drives NOVA's memory in the adventure (`src/store/memory.ts`, `src/story/state.ts`, unit-tested). Text in panels and in the accessible museum never fades; the effect can be turned off in settings |
| « un musée ouvert à toutes et tous, accessible au plus grand nombre » | Click/tap navigation, accessible HTML museum, FR / AR (RTL) / EN, reduced motion, contrast, keyboard, ARIA |
| « guider les Nuitudiants d’aujourd’hui pour contribuer à façonner l’avenir » | *Votre œuvre pour 2046*: on the ending screen (and in the accessible museum) each visitor writes the achievement they want to build; it is exhibited on the lobby plaque (stored only in `localStorage`) |
| « la 20ème édition » | Lobby plaque *La Nuit de l’Info · 20ᵉ édition* |
| « transmettre, inspirer » | Key idea first, depth on demand, sources, « inspired by / leads to » links, SAHEL-AQUA simulator, knowledge challenges with hints |

Technical constraints kept: no external 3D model loaded, static frontend on Vercel, no backend, no secrets, sound only after a user gesture.

## 7. NOVA's GLB model — temporarily disabled
NOVA is rendered procedurally, like everything else in the project: no external 3D model is loaded. The team's Blender model (`public/models/nova.glb`) and its renderer (`src/nova/NovaGlb.tsx`) are kept in the repository but disabled (`NOVA_GLB_URL = null` in `src/nova/config.ts`) until the selected challenges' rules confirm that an external model is allowed.
