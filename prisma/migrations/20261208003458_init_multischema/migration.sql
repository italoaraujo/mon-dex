-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "catalog";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "identity";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "trainer";

-- CreateTable
CREATE TABLE "catalog"."types" (
    "id" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."type_translations" (
    "typeId" INTEGER NOT NULL,
    "locale" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "type_translations_pkey" PRIMARY KEY ("typeId","locale")
);

-- CreateTable
CREATE TABLE "catalog"."abilities" (
    "id" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "abilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."ability_translations" (
    "abilityId" INTEGER NOT NULL,
    "locale" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "ability_translations_pkey" PRIMARY KEY ("abilityId","locale")
);

-- CreateTable
CREATE TABLE "catalog"."evolution_chains" (
    "id" INTEGER NOT NULL,
    "treeJson" JSONB NOT NULL,

    CONSTRAINT "evolution_chains_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."pokemons" (
    "id" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,
    "heightDecimeters" INTEGER NOT NULL,
    "weightHectograms" INTEGER NOT NULL,
    "hp" INTEGER NOT NULL,
    "attack" INTEGER NOT NULL,
    "defense" INTEGER NOT NULL,
    "specialAttack" INTEGER NOT NULL,
    "specialDefense" INTEGER NOT NULL,
    "speed" INTEGER NOT NULL,
    "spriteDefault" TEXT NOT NULL,
    "spriteArtwork" TEXT NOT NULL,
    "evolutionChainId" INTEGER,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pokemons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "catalog"."pokemon_translations" (
    "pokemonId" INTEGER NOT NULL,
    "locale" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "genus" TEXT,
    "flavorText" TEXT,

    CONSTRAINT "pokemon_translations_pkey" PRIMARY KEY ("pokemonId","locale")
);

-- CreateTable
CREATE TABLE "catalog"."pokemon_types" (
    "pokemonId" INTEGER NOT NULL,
    "typeId" INTEGER NOT NULL,
    "slot" INTEGER NOT NULL,

    CONSTRAINT "pokemon_types_pkey" PRIMARY KEY ("pokemonId","typeId")
);

-- CreateTable
CREATE TABLE "catalog"."pokemon_abilities" (
    "pokemonId" INTEGER NOT NULL,
    "abilityId" INTEGER NOT NULL,
    "isHidden" BOOLEAN NOT NULL DEFAULT false,
    "slot" INTEGER NOT NULL,

    CONSTRAINT "pokemon_abilities_pkey" PRIMARY KEY ("pokemonId","abilityId")
);

-- CreateTable
CREATE TABLE "catalog"."sync_logs" (
    "id" TEXT NOT NULL,
    "fromId" INTEGER NOT NULL,
    "toId" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "syncedCount" INTEGER NOT NULL DEFAULT 0,
    "errorCode" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trainer"."teams" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trainer"."team_slots" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "pokemonId" INTEGER NOT NULL,
    "slotPosition" INTEGER NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "team_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."sessions" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."accounts" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identity"."verifications" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "types_slug_key" ON "catalog"."types"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "abilities_slug_key" ON "catalog"."abilities"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "pokemons_slug_key" ON "catalog"."pokemons"("slug");

-- CreateIndex
CREATE INDEX "pokemons_slug_idx" ON "catalog"."pokemons"("slug");

-- CreateIndex
CREATE INDEX "pokemon_translations_locale_name_idx" ON "catalog"."pokemon_translations"("locale", "name");

-- CreateIndex
CREATE INDEX "pokemon_types_typeId_idx" ON "catalog"."pokemon_types"("typeId");

-- CreateIndex
CREATE UNIQUE INDEX "teams_userId_key" ON "trainer"."teams"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "team_slots_teamId_slotPosition_key" ON "trainer"."team_slots"("teamId", "slotPosition");

-- CreateIndex
CREATE UNIQUE INDEX "team_slots_teamId_pokemonId_key" ON "trainer"."team_slots"("teamId", "pokemonId");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "identity"."users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "identity"."sessions"("token");

-- AddForeignKey
ALTER TABLE "catalog"."type_translations" ADD CONSTRAINT "type_translations_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "catalog"."types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."ability_translations" ADD CONSTRAINT "ability_translations_abilityId_fkey" FOREIGN KEY ("abilityId") REFERENCES "catalog"."abilities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pokemons" ADD CONSTRAINT "pokemons_evolutionChainId_fkey" FOREIGN KEY ("evolutionChainId") REFERENCES "catalog"."evolution_chains"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pokemon_translations" ADD CONSTRAINT "pokemon_translations_pokemonId_fkey" FOREIGN KEY ("pokemonId") REFERENCES "catalog"."pokemons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pokemon_types" ADD CONSTRAINT "pokemon_types_pokemonId_fkey" FOREIGN KEY ("pokemonId") REFERENCES "catalog"."pokemons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pokemon_types" ADD CONSTRAINT "pokemon_types_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "catalog"."types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pokemon_abilities" ADD CONSTRAINT "pokemon_abilities_pokemonId_fkey" FOREIGN KEY ("pokemonId") REFERENCES "catalog"."pokemons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "catalog"."pokemon_abilities" ADD CONSTRAINT "pokemon_abilities_abilityId_fkey" FOREIGN KEY ("abilityId") REFERENCES "catalog"."abilities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trainer"."team_slots" ADD CONSTRAINT "team_slots_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "trainer"."teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "identity"."accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "identity"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
