import { GUEST_TEAM_STORAGE_KEY, MAX_TEAM_SLOTS } from '@mon-dex/shared';

function resolveStorage(explicit?: Storage | null): Storage | null {
  if (explicit !== undefined) {
    return explicit;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function sanitizeGuestIds(rawParsed: unknown): {
  ids: number[];
  wasCorrupted: boolean;
} {
  if (!Array.isArray(rawParsed)) {
    return { ids: [], wasCorrupted: true };
  }

  const seen = new Set<number>();
  const ids: number[] = [];
  let wasCorrupted = false;

  for (const item of rawParsed) {
    if (
      typeof item !== 'number' ||
      !Number.isInteger(item) ||
      item <= 0 ||
      seen.has(item) ||
      ids.length >= MAX_TEAM_SLOTS
    ) {
      wasCorrupted = true;
      continue;
    }
    seen.add(item);
    ids.push(item);
  }

  return { ids, wasCorrupted };
}

export function readGuestTeamIds(explicitStorage?: Storage | null): number[] {
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return [];
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(GUEST_TEAM_STORAGE_KEY);
  } catch {
    return [];
  }

  if (raw === null) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const { ids, wasCorrupted } = sanitizeGuestIds(parsed);
    if (wasCorrupted) {
      storage.setItem(GUEST_TEAM_STORAGE_KEY, JSON.stringify(ids));
    }
    return ids;
  } catch {
    try {
      storage.setItem(GUEST_TEAM_STORAGE_KEY, JSON.stringify([]));
    } catch {
      // Ignore storage quota/security errors during cleanup
    }
    return [];
  }
}

export function writeGuestTeamIds(
  ids: readonly number[],
  explicitStorage?: Storage | null,
): number[] {
  const { ids: sanitized } = sanitizeGuestIds([...ids]);
  const storage = resolveStorage(explicitStorage);
  if (storage) {
    try {
      storage.setItem(GUEST_TEAM_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota/security errors
    }
  }
  return sanitized;
}

export function clearGuestTeamIds(explicitStorage?: Storage | null): void {
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(GUEST_TEAM_STORAGE_KEY);
  } catch {
    // Ignore storage security errors
  }
}
