import type { EvolutionChainNodeDto } from '@mon-dex/shared';

export interface EvolutionChainNodeData {
  speciesId: number;
  slug: string;
  name: string;
  minLevel: number | null;
  trigger: string | null;
  itemSlug: string | null;
  evolvesTo: EvolutionChainNodeData[];
}

export class CatalogEvolutionChain {
  constructor(
    public readonly id: number,
    public readonly root: EvolutionChainNodeData,
  ) {}

  resolveAvailability(
    syncedSpeciesIds: ReadonlySet<number>,
    spriteBySpeciesId: ReadonlyMap<number, string>,
  ): EvolutionChainNodeDto {
    return this.mapNode(this.root, syncedSpeciesIds, spriteBySpeciesId);
  }

  private mapNode(
    node: EvolutionChainNodeData,
    syncedSpeciesIds: ReadonlySet<number>,
    spriteBySpeciesId: ReadonlyMap<number, string>,
  ): EvolutionChainNodeDto {
    const isSynced = syncedSpeciesIds.has(node.speciesId);
    return {
      speciesId: node.speciesId,
      slug: node.slug,
      name: node.name,
      spriteUrl: isSynced ? (spriteBySpeciesId.get(node.speciesId) ?? null) : null,
      minLevel: node.minLevel,
      trigger: node.trigger,
      itemSlug: node.itemSlug,
      isSynced,
      evolvesTo: node.evolvesTo.map((child) =>
        this.mapNode(child, syncedSpeciesIds, spriteBySpeciesId),
      ),
    };
  }
}
