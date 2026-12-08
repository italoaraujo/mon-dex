import type { PokemonTypeSlug } from '@mon-dex/shared';

export interface AppDictionary {
  meta: {
    siteTitle: string;
    siteDescription: string;
  };
  nav: {
    mainNavAriaLabel: string;
    brand: string;
    catalogLink: string;
    teamLink: string;
    languageLabel: string;
    ptBrButton: string;
    enButton: string;
    signIn: string;
    signUp: string;
    signOut: string;
    signedInAs: string;
  };
  catalog: {
    heroTitle: string;
    heroSubtitle: string;
    searchLabel: string;
    searchPlaceholder: string;
    clearSearch: string;
    filterByTypeLabel: string;
    allTypesLabel: string;
    resultsSummary: string;
    emptyTitle: string;
    emptyDescription: string;
    resetFilters: string;
    errorTitle: string;
    errorDescription: string;
    previousPage: string;
    nextPage: string;
    pageIndicator: string;
  };
  detail: {
    backToCatalog: string;
    pokedexEntryLabel: string;
    flavorHeading: string;
    flavorFallbackNotice: string;
    physicalHeading: string;
    heightLabel: string;
    weightLabel: string;
    abilitiesHeading: string;
    hiddenAbilityBadge: string;
    noAbilityDescription: string;
    statsHeading: string;
    statLabels: {
      hp: string;
      attack: string;
      defense: string;
      specialAttack: string;
      specialDefense: string;
      speed: string;
      total: string;
    };
    evolutionHeading: string;
    unsyncedBadge: string;
    noEvolution: string;
    levelPrefix: string;
    notFoundTitle: string;
    notFoundDescription: string;
  };
  team: {
    title: string;
    subtitle: string;
    guestHint: string;
    guestSignInCta: string;
    addToTeam: string;
    inTeam: string;
    teamFull: string;
    removeFromTeam: string;
    savedLocallyBadge: string;
    accountSyncedBadge: string;
    slotsCounter: string;
    slotLabel: string;
    emptySlotTitle: string;
    emptySlotCta: string;
    movePrevious: string;
    moveNext: string;
    mergeSuccessBanner: string;
    mergeSkippedNotice: string;
    dismissBanner: string;
    errorTeamFull: string;
    errorDuplicate: string;
    errorGeneric: string;
  };
  auth: {
    signInTitle: string;
    signUpTitle: string;
    emailLabel: string;
    passwordLabel: string;
    nameLabel: string;
    submitSignIn: string;
    submitSignUp: string;
  };
  types: Record<PokemonTypeSlug, string>;
}
