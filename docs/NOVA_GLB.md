# NOVA — contrat d'intégration du modèle GLB

Le robot affiché aujourd'hui est un **placeholder procédural** (`src/nova/NovaPlaceholder.tsx`).
Le modèle final, réalisé dans Blender, le remplace sans toucher au récit ni aux émotions.

## Activation
1. Exporter `nova.glb` dans `public/models/nova.glb`.
2. Dans `src/nova/config.ts`, remplacer `null` par `NOVA_GLB_ASSET` (`'/models/nova.glb'`).

Si le fichier est absent ou invalide, le placeholder reste affiché (repli automatique, aucune erreur bloquante).

## Export Blender (glTF 2.0 binaire)
- Format **.glb**, Y en haut, échelle : NOVA mesure environ **1,2 unité** de haut, origine au centre du corps.
- **Pas de compression Draco** : le décodeur Draco serait chargé depuis un CDN tiers. Meshopt ou aucune compression.
- Poids visé : **≤ 1,5 Mo**, textures ≤ 1024 px, matériaux PBR (Principled BSDF).
- Un matériau dont le nom contient **`Glow`** (ex. `NovaGlow` pour les yeux et l'anneau) : son émission est pilotée par l'émotion et la mémoire de NOVA.

## Animations (actions Blender → clips glTF)
Noms reconnus (casse indifférente). Un clip manquant retombe sur `Idle`, jamais sur `Talk`.

| Clip | Émotions (`src/nova/emotion.ts`) |
|---|---|
| `Idle` | calme (par défaut) |
| `Happy` | joie : rencontre, souvenir retrouvé |
| `Think` | curiosité |
| `Sad` | inquiétude et effacement (départ, disparition, retour en 2026) |
| `Wave` | émerveillement : révélation finale |
| `Talk` | joué par-dessus (poids 0,8) tant que la synthèse vocale parle |

Clips en boucle, 2 à 3 s, sans déplacement de la racine. Les yeux (`Oeil.L/R`) portent les morphs `Happy`, `Sad`, `Think`, `Blink`, pilotés par les clips.

## Ce que le code contrôle (ne pas animer dans Blender)
- l'opacité globale et le scintillement quand la mémoire est faible ;
- la couleur et l'intensité d'émission des matériaux `Glow` ;
- la position à l'écran, l'échelle et le flottement : `src/nova/rig.ts` centre le modèle et ramène sa hauteur à 1,45 unité (1,6 en portrait), soit l'emprise du placeholder ; `StageScene` place ensuite NOVA comme avant ;
- la vitesse des clips : ralentie quand la mémoire est faible, pendant la désintégration et en mouvement réduit ; brève accélération et éclat quand un souvenir revient ;
- la pulsation des matériaux `Glow` pendant que NOVA parle.

Un mesh sans matériau (la tête de l'export actuel) reçoit le matériau `M_Blanc_Coque`.

## Modèle livré
`public/models/nova.glb` : 1 038 592 octets, Blender glTF I/O 5.2, sans Draco ni extension requise, 9 matériaux dont `Glow`, clips `Idle`, `Happy`, `Sad`, `Talk`, `Think`, `Wave`. Vérifié par `tests/unit/nova.test.ts`.
**Désactivé temporairement** (`NOVA_GLB_URL = null`) : les règlements des défis n'ont pas confirmé qu'un modèle 3D externe est autorisé. NOVA utilise le placeholder procédural (mêmes émotions, voix et effacement). Le modèle et son intégration (`NovaGlb.tsx`, `rig.ts`, test) sont conservés ; pour le réactiver une fois la règle confirmée, mettre `NOVA_GLB_URL = NOVA_GLB_ASSET` et adapter le test et `CLAUDE.md`.

Séparation : le récit (`src/story/script.ts`) choisit l'émotion, `src/story/state.ts` calcule la mémoire, `src/nova/emotion.ts` traduit l'émotion en paramètres, `src/nova/Nova.tsx` choisit le rendu (GLB ou placeholder).
