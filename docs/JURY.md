# CHRONOS 2046 — Dossier du jury · ملف لجنة التحكيم

Live: https://chronos-2046.vercel.app · Code: https://github.com/ysl-lh/chronos-2046

**Jury demo mode:** open `https://chronos-2046.vercel.app/?jury` (or the « Démo jury » button on the welcome screen). A floating panel gives one-click access to every key moment. Saved progress is **never modified**: the demo runs on a temporary, empty progress and the real save is restored when leaving the mode (unit-tested in `tests/unit/store.test.ts`, e2e-tested in `museum.spec.ts`).

---

## 1. Présentation en 3 minutes (français)

**0:00 – Accroche (20 s).** « Imaginez : vous êtes en 2026, une IA inconnue vous projette en 2046, au Musée de l’Humanité. Votre mémoire s’efface. Pour la retrouver, il faut redécouvrir ce que l’humanité a accompli. » *(Écran d’accueil — la langue par défaut est le français ; montrer le sélecteur Français / العربية / English.)*

**0:20 – Trois façons de visiter (20 s).** « Un visiteur n’a pas besoin d’apprendre à jouer. Visite guidée recommandée, exploration libre, ou Musée accessible en HTML pur, sans WebGL. Le contenu est identique et la progression partagée. » *(Cliquer sur « Visite guidée ».)*

**0:40 – Visite guidée & navigation au clic (40 s).** « Un clic ou un toucher suffit : la caméra vous emmène, en contournant les obstacles. Boutons Hall, Plan, Précédent, Suivant toujours visibles ; le clavier et la souris style FPS restent une option avancée. » *(Faire *Suivant* deux fois ; ouvrir « En savoir plus » ; montrer « L’essentiel » puis « Aller plus loin », sources vérifiées.)*

**1:20 – Histoire réelle vs futur fictif (30 s).** « 12 œuvres historiques 2007–2021, sourcées. 8 scénarios 2027–2046 clairement étiquetés *fictifs*. » *(Mode jury : « Œuvre fictive » → SAHEL-AQUA ; manipuler le simulateur : panneaux solaires → litres d’eau → personnes servies, hypothèses affichées.)*

**1:50 – Frise & défis (20 s).** « Frise 2006–2046 : réel à gauche, imaginé à droite ; chaque œuvre relie le passé à ses futurs possibles. Les défis donnent un indice qui renvoie à l’œuvre concernée. » *(Jury : Frise, puis Terminal de connaissance.)*

**2:10 – Arabe & accessibilité (30 s).** « Passage à l’arabe en direct : interface en miroir, typographie arabe, panneaux 3D en arabe. Clavier, lecteurs d’écran, mouvements réduits, contraste. » *(Basculer FR → AR ; ouvrir le Musée accessible.)*

**2:40 – Final (20 s).** « Le portail final : 2046 → 2026. Les souvenirs rapportés, et une conviction : l’avenir n’est pas une prophétie, c’est une somme de choix. » *(Jury : « Portail final ».)*

---

## 2. العرض في 3 دقائق (العربية)

**0:00 – المدخل (20 ث).** «تخيّلوا: أنتم في عام 2026، وذكاء مجهول ينقلكم إلى عام 2046، إلى متحف الإنسانية. وذاكرتكم تتلاشى. لاستعادتها عليكم أن تعيدوا اكتشاف ما أنجزته البشرية.» *(شاشة الترحيب — يمكن التبديل بين Français / العربية / English.)*

**0:20 – ثلاث طرق للزيارة (20 ث).** «لا يحتاج الزائر إلى تعلّم أي أزرار: جولة إرشادية موصى بها، أو استكشاف حر، أو متحف ميسَّر بصفحات HTML دون ثلاثي الأبعاد. المحتوى نفسه والتقدّم مشترك.» *(اضغطوا «جولة إرشادية».)*

**0:40 – التنقل بالنقر (40 ث).** «نقرة أو لمسة تكفي: تنتقل الكاميرا بكم متفادية العوائق. أزرار البهو والخريطة والسابق والتالي ظاهرة دائمًا، أما لوحة المفاتيح والفأرة فخيار متقدّم.» *(«التالي» مرتين؛ «اعرف المزيد»؛ «الفكرة الأساسية» ثم «تعمّق أكثر» والمصادر.)*

**1:20 – الواقع مقابل الخيال (30 ث).** «12 عملًا تاريخيًا موثّقًا بمصادر (2007–2021)، و8 سيناريوهات مستقبلية (2027–2046) موسومة بوضوح بأنها خيالية.» *(وضع اللجنة: «عمل خيالي» ← ساحل-أكوا؛ جرّبوا المحاكي: ألواح شمسية ← لترات الماء ← عدد المستفيدين، والافتراضات معلنة.)*

**1:50 – الخط الزمني والتحديات (20 ث).** «خط زمني 2006–2046: الواقع على جانب والمتخيَّل على الآخر، وكل عمل يربط الماضي بمستقبله المحتمل. وعند الخطأ في التحدي يظهر تلميح يقود إلى العمل المعني.»

**2:10 – العربية وإتاحة الوصول (30 ث).** «تبديل فوري إلى العربية: واجهة معكوسة، خط عربي، ولافتات ثلاثية الأبعاد بالعربية. ولوحة المفاتيح وقارئات الشاشة وتقليل الحركة والتباين.» *(بدّلوا FR ← AR، ثم افتحوا المتحف الميسَّر.)*

**2:40 – الخاتمة (20 ث).** «البوابة الأخيرة: من 2046 إلى 2026. نحمل ذكرياتنا وقناعة واحدة: المستقبل ليس نبوءة بل حصيلة خياراتنا.» *(وضع اللجنة: «البوابة النهائية».)*

---

## 3. Innovation in one paragraph
A museum that **needs no 3D model file**: every mesh, material and texture is generated in code (≈ 20 procedural exhibit models, GLSL portal and hologram shaders, canvas-generated textures and signage in French, Arabic and English). The visitor navigates by **point-and-click pathfinding** (grid BFS + line-of-sight smoothing), so children, older adults and non-gamers never face WASD or pointer-lock. The **same content** is available as a 3D museum and as an accessible HTML museum with shared progress.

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

## 6. How the project meets the competition scenario
| Requirement (from the brief) | Where |
|---|---|
| Fully procedural 3D, no Blender / external models | `src/exhibits/models.tsx`, `src/world/*`, no GLTF/GLB/FBX/OBJ in the repo |
| Static frontend, Vercel, no secrets | `vercel.json`, no backend, no env vars |
| Historical accuracy and sources; future labelled fictional | `src/data/exhibits.ts`, `KindBadge`, fictional note, timeline split |
| Educational content never gated | Accessible museum, journal/timeline openable from the start, jury mode |
| Sound never before a gesture | `src/audio/engine.ts` unlocked by user input |
| Accessibility | HTML museum, ARIA dialogs, keyboard, reduced motion, contrast, labels |
| Multilingual | FR (default) / AR (RTL) / EN, live switching, persisted |
| Story of the visitor pulled 2026 → 2046 | Intro, memory gameplay, 2046 → 2026 ending |

*Note:* the official Nuit de l’Info 2026 text could not be retrieved online; compliance is documented against the scenario provided in the project brief.
