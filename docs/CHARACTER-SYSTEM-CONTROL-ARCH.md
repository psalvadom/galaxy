# Character System CONTROL/ARCH contract v1

Baseline: P0.35.31. This slice is additive. Existing restaurant gameplay remains authoritative.

## Ownership boundary

CONTROL/ARCH owns only:

- `character-contracts.js`
- `character-visual-adapter.js`
- `character-contract-smoke.mjs`
- this document

CHARACTER owns Character Lab, Character implementation, local editor state, humanoid rendering/assets and adapter implementation. `character-system.js` is treated as CHARACTER-owned because it appeared from parallel work during reconstruction.

GAME owns runtime integration in `app.js` and any GAME-side HTML/CSS wiring. GAME must not implement seed/DNA logic itself.

No branch may edit another lane's owned files without explicit coordination.

## CharacterDNA v1

`CharacterDNA` is physical appearance only. It must not contain restaurant id, role, uniform, skills, energy, fatigue, stress, morale, jobs, economy or gameplay state.

Canonical shape:

```js
{
  version: 1,
  origin: 'seeded' | 'custom',
  seed: '...' | null,
  algorithm: 'xmur3-mulberry32-v1' | null,
  traits: {
    height, shoulders, torso, legs, head,
    skin, hairStyle, hairColor
  }
}
```

A seeded DNA is canonical only when `generateCharacterDNA(seed)` reproduces every trait exactly. Manual edits or lock-preserving mixed randomization produce `origin: 'custom'`, with `seed` and `algorithm` set to `null`; this prevents a custom appearance from falsely claiming reproducibility from a seed.

Trait locks are Character Lab editor state, not physical identity and not part of CharacterDNA.

## Deterministic seed contract

Algorithm is frozen as `xmur3-mulberry32-v1`:

1. normalize seed with `String(seed).trim()` and reject empty values;
2. xmur3 hashes the normalized UTF-16 JavaScript string to one uint32;
3. mulberry32 produces the random stream;
4. traits are consumed in `CHARACTER_TRAIT_ORDER` only;
5. range traits select a discrete inclusive `step` slot;
6. choice traits select by `floor(random * values.length)`.

Changing algorithm, trait order, range bounds, steps or choice ordering requires a new seed-contract/DNA version. Existing v1 output must remain reproducible forever.

## Visual adapter seam

GAME must keep a stable `actorRoot` as the object that moves through the restaurant. GAME owns:

- position/rotation/visibility;
- `workerKey`, `staffEntityId`, owner binding;
- pathfinding/navigation;
- interaction hit targets;
- selection halo/status/locator UI;
- all energy, emotion, jobs, queues and gameplay skills.

A `CharacterVisualAdapter` may only mount render content below that root:

```js
{
  contractVersion: 1,
  mode: 'primitive' | 'humanoid',
  mount({ actorRoot, characterId, dna, presentation }) => handle,
  update(handle, { dna?, presentation? }) => void,
  dispose(handle) => void
}
```

`presentation` is transient and separate from DNA: `{version:1, roleId, uniformId, activity, emotion}`. Changing a worker from waiter to another role may change presentation but must not change CharacterDNA.

## Feature flag

Default is always `primitive`.

Humanoid resolves only when all conditions are true:

1. `rpmx.character.humanoid.v1` is enabled;
2. a concrete `characterId` is targeted by `rpmx.character.target.v1`;
3. the same character is being rendered;
4. a humanoid adapter is registered and available.

Any missing/invalid condition falls back to `primitive`. Enabling the flag without a target must never replace all current agents.

## GAME ↔ CHARACTER integration contract

The first real-scene slice should be one targeted character only.

GAME provides `actorRoot`, stable `characterId`, CharacterDNA and presentation to the selected adapter. CHARACTER never owns restaurant movement or worker state. GAME never knows humanoid asset-vendor internals.

The Character/CharacterDNA identity layer remains independent of Restaurant. A temporary scene binding may map `staffEntityId -> characterId`, but that binding is integration state, not DNA and not restaurant ownership.

## Merge gates

1. `character-contract-smoke.mjs` passes.
2. Same seed has byte-equivalent DNA fingerprint across repeated generation.
3. Seeded DNA with any trait mutation is rejected as non-canonical.
4. Custom DNA contains no seed claim.
5. Feature disabled => `primitive`.
6. Feature enabled without exact target => `primitive`.
7. Humanoid unavailable => `primitive`.
8. Existing gameplay works without importing any humanoid implementation.
9. No DB migration and no cloud persistence.

## Runtime targeting extension v1

`rpmx.character.target.v1` remains the backward-compatible single-target key.
`rpmx.character.targets.v1` is an additive JSON array of exact actor ids.
The effective target set is the union of the legacy target and the array.
The humanoid feature flag is still required; there is no wildcard or global replace mode.

The first multi-actor runtime slice targets only `cook` and `waiter`.
`busser`, `dishwasher`, owner, guests, gameplay state and navigation remain unchanged.
Each actor keeps its existing `THREE.Group` authority/root and primitive fallback.

Presentation now separates `activity` (animation) from `propActivity` (contextual prop).
This permits a waiter to use `walk` while carrying the `tray` presentation prop.
`emotionLevel` remains transient presentation state and is not CharacterDNA.
