import type { AlgorithmVisualization } from './types';

/** Tự phát hiện mọi file trong `algorithms/`; tên file = topic id. */
const modules = import.meta.glob<AlgorithmVisualization>('./algorithms/*.ts', {
  import: 'default',
});

function keyOf(topicId: string): string {
  return `./algorithms/${topicId}.ts`;
}

export function hasVisualization(topicId: string): boolean {
  return keyOf(topicId) in modules;
}

export async function loadVisualization(
  topicId: string,
): Promise<AlgorithmVisualization | null> {
  const loader = modules[keyOf(topicId)];
  return loader ? loader() : null;
}

export function listVisualizationIds(): string[] {
  return Object.keys(modules).map((k) =>
    k.replace('./algorithms/', '').replace('.ts', ''),
  );
}
