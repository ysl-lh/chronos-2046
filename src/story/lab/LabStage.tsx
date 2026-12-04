import { useEffect, type ComponentType } from 'react';
import type { LabSceneProps } from './common';
import type { LabId } from './labs';
import { AttentionScene } from './scenes/Attention';
import { GeneScene } from './scenes/Gene';
import { ProteinScene } from './scenes/Protein';
import { SahelScene } from './scenes/Sahel';
import { SolarScene } from './scenes/Solar';

const SCENES: Record<LabId, ComponentType<LabSceneProps>> = {
  greenwall: SahelScene,
  crispr: GeneScene,
  transformer: AttentionScene,
  solar: SolarScene,
  alphafold: ProteinScene,
};

export function LabStage({ id, ...props }: LabSceneProps & { id: LabId }) {
  const Scene = SCENES[id];
  useEffect(() => () => void (document.body.style.cursor = ''), [id]);
  return <Scene {...props} />;
}
