# NOVA — contrat d'intégration du modèle GLB

Le robot affiché aujourd'hui est un **placeholder procédural** (`src/nova/NovaPlaceholder.tsx`).
Le modèle final, réalisé dans Blender, le remplace sans toucher au récit ni aux émotions.

## Activation
1. Exporter `nova.glb` dans `public/models/nova.glb`.
2. Dans `src/nova/config.ts`, remplacer `null` par `'/models/nova.glb'`.

Si le fichier est absent ou invalide, le placeholder reste affiché (repli automatique, aucune erreur bloquante).

## Export Blender (glTF 2.0 binaire)
- Format **.glb**, Y en haut, échelle : NOVA mesure environ **1,2 unité** de haut, origine au centre du corps.
- **Pas de compression Draco** : le décodeur Draco serait chargé depuis un CDN tiers. Meshopt ou aucune compression.
- Poids visé : **≤ 1,5 Mo**, textures ≤ 1024 px, matériaux PBR (Principled BSDF).
- Un matériau dont le nom contient **`Glow`** (ex. `NovaGlow` pour les yeux et l'anneau) : son émission est pilotée par l'émotion et la mémoire de NOVA.

## Animations (actions Blender → clips glTF)
Noms reconnus (casse indifférente). Tous sont optionnels ; un clip manquant retombe sur `Idle`.

| Clip | Utilisé quand |
|---|---|
| `Idle` | état calme (par défaut) |
| `Happy` | joie : rencontre, souvenir retrouvé |
| `Curious` | curiosité |
| `Worried` | inquiétude : départ, retour en 2026 |
| `Fade` | NOVA s'efface |
| `Wave` | émerveillement : révélation finale |
| `Talk` | joué par-dessus pendant que NOVA parle (synthèse vocale) |

Clips en boucle, 2 à 4 s, sans déplacement de la racine (le flottement est ajouté par le code).

## Ce que le code contrôle (ne pas animer dans Blender)
- l'opacité globale et le scintillement quand la mémoire est faible ;
- la couleur et l'intensité d'émission des matériaux `Glow` ;
- la position à l'écran, l'échelle et le flottement.

Séparation : le récit (`src/story/script.ts`) choisit l'émotion, `src/story/state.ts` calcule la mémoire, `src/nova/emotion.ts` traduit l'émotion en paramètres, `src/nova/Nova.tsx` choisit le rendu (GLB ou placeholder).
