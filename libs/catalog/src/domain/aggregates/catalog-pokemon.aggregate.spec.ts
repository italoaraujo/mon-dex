import {
  CatalogEvolutionChain,
  EvolutionChainNodeData,
} from './catalog-evolution-chain.entity';
import {
  CatalogPokemon,
  LocalizedTextMap,
  PokemonBaseStats,
} from './catalog-pokemon.aggregate';

describe('Catalog Domain Models', () => {
  describe('PokemonBaseStats (CAT-04)', () => {
    it('computes total from all six base stats', () => {
      const stats = new PokemonBaseStats(35, 55, 40, 50, 50, 90);
      expect(stats.total).toBe(320);
      expect(stats.toDto()).toEqual({
        hp: 35,
        attack: 55,
        defense: 40,
        specialAttack: 50,
        specialDefense: 50,
        speed: 90,
        total: 320,
      });
    });

    it('rejects negative stat values', () => {
      expect(() => new PokemonBaseStats(-1, 50, 50, 50, 50, 50)).toThrow();
    });
  });

  describe('LocalizedTextMap (I18N-02)', () => {
    it('LocalizedTextMap falls back to en when requested locale is absent', () => {
      const textMap = new LocalizedTextMap({
        en: {
          name: 'Pikachu',
          genus: 'Mouse Pokémon',
          flavorText: 'Stores electricity in its cheeks.',
        },
        'pt-BR': {
          name: 'Pikachu',
          genus: null,
          flavorText: null,
        },
      });

      const resolvedPt = textMap.resolve('pt-BR');
      expect(resolvedPt.name).toBe('Pikachu');
      expect(resolvedPt.genus).toBe('Mouse Pokémon');
      expect(resolvedPt.flavorText).toBe('Stores electricity in its cheeks.');

      const onlyEn = new LocalizedTextMap({
        en: { name: 'Static', description: 'May cause paralysis.' },
      });
      expect(onlyEn.resolve('pt-BR')).toEqual({
        name: 'Static',
        description: 'May cause paralysis.',
        genus: null,
        flavorText: null,
      });
    });
  });

  describe('CatalogEvolutionChain (CAT-05)', () => {
    const eeveeTree: EvolutionChainNodeData = {
      speciesId: 133,
      slug: 'eevee',
      name: 'Eevee',
      minLevel: null,
      trigger: null,
      itemSlug: null,
      evolvesTo: [
        {
          speciesId: 134,
          slug: 'vaporeon',
          name: 'Vaporeon',
          minLevel: null,
          trigger: 'use-item',
          itemSlug: 'water-stone',
          evolvesTo: [],
        },
        {
          speciesId: 196,
          slug: 'espeon',
          name: 'Espeon',
          minLevel: null,
          trigger: 'level-up',
          itemSlug: null,
          evolvesTo: [],
        },
      ],
    };

    it('CatalogEvolutionChain marks unsynced species nodes as non-clickable', () => {
      const chain = new CatalogEvolutionChain(67, eeveeTree);
      const synced = new Set<number>([133, 134]);
      const sprites = new Map<number, string>([
        [133, 'https://img/133.png'],
        [134, 'https://img/134.png'],
      ]);

      const dto = chain.resolveAvailability(synced, sprites);

      expect(dto.isSynced).toBe(true);
      expect(dto.spriteUrl).toBe('https://img/133.png');
      expect(dto.evolvesTo[0]).toMatchObject({
        speciesId: 134,
        slug: 'vaporeon',
        isSynced: true,
        spriteUrl: 'https://img/134.png',
      });
      expect(dto.evolvesTo[1]).toMatchObject({
        speciesId: 196,
        slug: 'espeon',
        isSynced: false,
        spriteUrl: null,
      });
    });
  });

  describe('CatalogPokemon Aggregate', () => {
    it('projects summary and detail DTOs in the requested locale', () => {
      const pokemon = new CatalogPokemon({
        id: 25,
        slug: 'pikachu',
        heightDecimeters: 4,
        weightHectograms: 60,
        spriteDefault: 'https://img/25.png',
        spriteArtwork: 'https://img/art/25.png',
        stats: new PokemonBaseStats(35, 55, 40, 50, 50, 90),
        translations: new LocalizedTextMap({
          en: {
            name: 'Pikachu',
            genus: 'Mouse Pokémon',
            flavorText: 'When several of these Pokémon gather...',
          },
        }),
        types: [
          {
            slot: 1,
            slug: 'electric',
            translations: new LocalizedTextMap({
              'pt-BR': { name: 'Elétrico' },
              en: { name: 'Electric' },
            }),
          },
        ],
        abilities: [
          {
            slot: 1,
            slug: 'static',
            isHidden: false,
            translations: new LocalizedTextMap({
              en: { name: 'Static', description: 'Contact may paralyze.' },
            }),
          },
        ],
        evolutionChainId: 10,
      });

      expect(pokemon.toSummaryDto('pt-BR')).toEqual({
        id: 25,
        slug: 'pikachu',
        name: 'Pikachu',
        spriteDefault: 'https://img/25.png',
        spriteArtwork: 'https://img/art/25.png',
        types: [{ slug: 'electric', name: 'Elétrico' }],
        stats: {
          hp: 35,
          attack: 55,
          defense: 40,
          specialAttack: 50,
          specialDefense: 50,
          speed: 90,
          total: 320,
        },
      });

      expect(pokemon.toDetailDto('pt-BR', null)).toMatchObject({
        id: 25,
        stats: { total: 320 },
        flavorText: 'When several of these Pokémon gather...',
        abilities: [
          {
            slug: 'static',
            name: 'Static',
            description: 'Contact may paralyze.',
            isHidden: false,
          },
        ],
      });
    });

    it('includes base stats in summary DTO for catalog cards', () => {
      const charizard = new CatalogPokemon({
        id: 6,
        slug: 'charizard',
        heightDecimeters: 17,
        weightHectograms: 905,
        spriteDefault: 'https://img/6.png',
        spriteArtwork: 'https://img/art/6.png',
        stats: new PokemonBaseStats(78, 84, 78, 109, 85, 100),
        translations: new LocalizedTextMap({
          en: { name: 'Charizard' },
        }),
        types: [
          {
            slot: 1,
            slug: 'fire',
            translations: new LocalizedTextMap({ en: { name: 'Fire' } }),
          },
          {
            slot: 2,
            slug: 'flying',
            translations: new LocalizedTextMap({ en: { name: 'Flying' } }),
          },
        ],
        abilities: [],
        evolutionChainId: 2,
      });

      expect(charizard.toSummaryDto('en').stats).toEqual({
        hp: 78,
        attack: 84,
        defense: 78,
        specialAttack: 109,
        specialDefense: 85,
        speed: 100,
        total: 534,
      });
    });
  });
});
