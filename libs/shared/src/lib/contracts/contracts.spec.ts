import {
  AddTeamMemberSchema,
  DomainException,
  ListPokemonsQuerySchema,
  MergeGuestTeamSchema,
  ReorderTeamSlotsSchema,
  SupportedLocaleSchema,
  SyncCatalogRequestSchema,
  parseGuestTeamStorage,
  resolveSupportedLocale,
} from '../../index';

class SampleDomainError extends DomainException {
  constructor(message: string) {
    super('SAMPLE_ERROR', message);
  }
}

describe('Shared DDD Kernel & Zod Contracts', () => {
  describe('DomainException', () => {
    it('preserves code, message, name, and Error prototype', () => {
      const err = new SampleDomainError('invalid state');
      expect(err).toBeInstanceOf(Error);
      expect(err).toBeInstanceOf(DomainException);
      expect(err.code).toBe('SAMPLE_ERROR');
      expect(err.message).toBe('invalid state');
      expect(err.name).toBe('SampleDomainError');
    });
  });

  describe('Locale contracts (I18N-01)', () => {
    it('defaults to pt-BR and accepts supported locales', () => {
      expect(SupportedLocaleSchema.parse('pt-BR')).toBe('pt-BR');
      expect(SupportedLocaleSchema.parse('en')).toBe('en');
      expect(() => SupportedLocaleSchema.parse('fr')).toThrow();
    });

    it('sanitizes and resolves locale strings safely to pt-BR or en', () => {
      expect(resolveSupportedLocale(undefined)).toBe('pt-BR');
      expect(resolveSupportedLocale(null)).toBe('pt-BR');
      expect(resolveSupportedLocale('invalid-locale')).toBe('pt-BR');
      expect(resolveSupportedLocale('pt')).toBe('pt-BR');
      expect(resolveSupportedLocale('pt-BR')).toBe('pt-BR');
      expect(resolveSupportedLocale('en')).toBe('en');
      expect(resolveSupportedLocale('en-US')).toBe('en');
    });
  });

  describe('ListPokemonsQuerySchema (CAT-01, CAT-02, CAT-03)', () => {
    it('applies defaults and coerces numeric query parameters', () => {
      const parsed = ListPokemonsQuerySchema.parse({
        page: '2',
        limit: '30',
        search: ' #025 ',
        type: 'electric',
        locale: 'en',
      });

      expect(parsed).toEqual({
        page: 2,
        limit: 30,
        search: '#025',
        type: 'electric',
        locale: 'en',
      });

      expect(ListPokemonsQuerySchema.parse({})).toEqual({
        page: 1,
        limit: 20,
        locale: 'pt-BR',
      });
    });

    it('rejects out-of-bounds page, limit, oversized search, and unknown type slug', () => {
      expect(ListPokemonsQuerySchema.safeParse({ page: 0 }).success).toBe(false);
      expect(ListPokemonsQuerySchema.safeParse({ limit: 0 }).success).toBe(false);
      expect(ListPokemonsQuerySchema.safeParse({ limit: 61 }).success).toBe(false);
      expect(
        ListPokemonsQuerySchema.safeParse({ search: 'a'.repeat(81) }).success,
      ).toBe(false);
      expect(
        ListPokemonsQuerySchema.safeParse({ type: 'shadow-unknown' }).success,
      ).toBe(false);
    });
  });

  describe('SyncCatalogRequestSchema (SYNC-01)', () => {
    it('defaults to Generation 1 (1..151)', () => {
      expect(SyncCatalogRequestSchema.parse({})).toEqual({
        fromId: 1,
        toId: 151,
      });
    });

    it('rejects invalid ranges and batches larger than 200', () => {
      expect(
        SyncCatalogRequestSchema.safeParse({ fromId: 0, toId: 10 }).success,
      ).toBe(false);
      expect(
        SyncCatalogRequestSchema.safeParse({ fromId: 1, toId: 1026 }).success,
      ).toBe(false);
      expect(
        SyncCatalogRequestSchema.safeParse({ fromId: 50, toId: 10 }).success,
      ).toBe(false);
      expect(
        SyncCatalogRequestSchema.safeParse({ fromId: 1, toId: 201 }).success,
      ).toBe(false);
      expect(
        SyncCatalogRequestSchema.safeParse({ fromId: 1, toId: 200 }).success,
      ).toBe(true);
    });
  });

  describe('Trainer Team schemas and guest storage parser (TEAM-01, TEAM-02, TEAM-03)', () => {
    it('validates positive integer pokemonId on AddTeamMemberSchema', () => {
      expect(AddTeamMemberSchema.parse({ pokemonId: 25 })).toEqual({
        pokemonId: 25,
      });
      expect(AddTeamMemberSchema.safeParse({ pokemonId: 0 }).success).toBe(false);
      expect(AddTeamMemberSchema.safeParse({ pokemonId: 1.5 }).success).toBe(
        false,
      );
    });

    it('enforces 1..6 unique positive IDs on ReorderTeamSlotsSchema', () => {
      expect(
        ReorderTeamSlotsSchema.parse({ pokemonIds: [25, 6, 1] }),
      ).toEqual({ pokemonIds: [25, 6, 1] });
      expect(ReorderTeamSlotsSchema.safeParse({ pokemonIds: [] }).success).toBe(
        false,
      );
      expect(
        ReorderTeamSlotsSchema.safeParse({ pokemonIds: [1, 2, 3, 4, 5, 6, 7] })
          .success,
      ).toBe(false);
      expect(
        ReorderTeamSlotsSchema.safeParse({ pokemonIds: [25, 25] }).success,
      ).toBe(false);
    });

    it('accepts 0..6 IDs on MergeGuestTeamSchema', () => {
      expect(MergeGuestTeamSchema.parse({ pokemonIds: [] })).toEqual({
        pokemonIds: [],
      });
      expect(
        MergeGuestTeamSchema.safeParse({ pokemonIds: [1, 2, 3, 4, 5, 6, 7] })
          .success,
      ).toBe(false);
    });

    it('parses valid guest team localStorage and resets safely on tampered values', () => {
      expect(parseGuestTeamStorage('[25, 6, 25, 1, 2, 3, 4, 5]')).toEqual([
        25, 6, 1, 2, 3, 4,
      ]);
      expect(parseGuestTeamStorage(null)).toEqual([]);
      expect(parseGuestTeamStorage('not-json{')).toEqual([]);
      expect(parseGuestTeamStorage('{"pokemonIds":[1]}')).toEqual([]);
      expect(parseGuestTeamStorage('[0, -1, "pikachu"]')).toEqual([]);
    });
  });
});
