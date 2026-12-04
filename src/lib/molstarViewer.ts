// Thin wrapper around Mol* for a controls-free 3D cartoon that blends into the oat card.
// Structures are bundled locally in /public/structures (the proxy blocks RCSB/PDBe),
// and mapped to candidates by size — they are *illustrative stand-ins*, not the designed
// backbones (the candidates are mock). The UI says so.

import { createPluginUI } from 'molstar/lib/mol-plugin-ui';
import { renderReact18 } from 'molstar/lib/mol-plugin-ui/react18';
import { DefaultPluginUISpec } from 'molstar/lib/mol-plugin-ui/spec';
import type { PluginUIContext } from 'molstar/lib/mol-plugin-ui/context';
import { PluginConfig } from 'molstar/lib/mol-plugin/config';
import { Color } from 'molstar/lib/mol-util/color';

const OAT = 0xf5f4ed;

const STRUCTS = [
  { file: '1A8O.pdb', maxLen: 100 },
  { file: '2BEG.pdb', maxLen: 160 },
  { file: '1LCD.pdb', maxLen: 220 },
  { file: '2XHE.pdb', maxLen: Infinity },
];

export function structureFor(length: number): string {
  const s = STRUCTS.find((x) => length < x.maxLen) ?? STRUCTS[STRUCTS.length - 1];
  return `/structures/${s.file}`;
}

export function pdbIdFor(length: number): string {
  return structureFor(length).split('/').pop()!.replace('.pdb', '');
}

export async function initViewer(target: HTMLElement): Promise<PluginUIContext> {
  const spec = DefaultPluginUISpec();
  const plugin = await createPluginUI({
    target,
    render: renderReact18,
    spec: {
      ...spec,
      layout: { initial: { isExpanded: false, showControls: false } },
      components: {
        ...spec.components,
        controls: { left: 'none', right: 'none', top: 'none', bottom: 'none' },
        remoteState: 'none',
      },
      config: [
        ...(spec.config ?? []),
        [PluginConfig.Viewport.ShowExpand, false],
        [PluginConfig.Viewport.ShowControls, false],
        [PluginConfig.Viewport.ShowSettings, false],
        [PluginConfig.Viewport.ShowSelectionMode, false],
        [PluginConfig.Viewport.ShowAnimation, false],
        [PluginConfig.Viewport.ShowTrajectoryControls, false],
      ],
    },
  });
  plugin.canvas3d?.setProps({
    renderer: { backgroundColor: Color(OAT) },
    camera: { helper: { axes: { name: 'off', params: {} } } },
  });
  return plugin;
}

export async function loadStructure(plugin: PluginUIContext, url: string) {
  await plugin.clear();
  const data = await plugin.builders.data.download({ url, isBinary: false }, { state: { isGhost: true } });
  const trajectory = await plugin.builders.structure.parseTrajectory(data, 'pdb');
  await plugin.builders.structure.hierarchy.applyPreset(trajectory, 'default');
  plugin.canvas3d?.requestCameraReset();
}
