// Voice / FX preset library: the effect catalog, the presets shipped with the
// studio and the pure helpers that add, edit, refine, share and store them.

export const OWN_AUTHOR = "@you"
export const DEFAULT_PRESET_COVER = "/presets/new-preset.jpg"

export const FX_COVER_CHOICES = [
  "/presets/new-preset.jpg",
  "/presets/looks-can-kill.jpg",
  "/presets/hypevox.jpg",
  "/presets/west-dubai.jpg",
  "/presets/quevedo.jpg",
  "/presets/rnb.jpg",
  "/presets/saucedo.jpg",
  "/presets/ih8ithere.jpg",
  "/presets/phone-mic.jpg",
] as const

export type FxPreviewKind =
  | "gate"
  | "sliders"
  | "fadersTeal"
  | "spectrum"
  | "knobs4"
  | "limiter"
  | "knobs3"
  | "knobs2"
  | "bars"
  | "fadersBeige"
  | "strips"
  | "knob"
  | "tube"

export interface FxParamDef {
  key: string
  label: string
  info: string
  unit: string
  min: number
  max: number
  step: number
  defaultValue: number
  decimals?: number
}

export const FX_CATEGORIES = [
  "Recommended",
  "One Knobs",
  "Polish",
  "Amps",
  "Reverb",
  "Equalizer",
  "Compressor",
  "Gate",
] as const
export type FxCategory = (typeof FX_CATEGORIES)[number]

export interface FxEffectDef {
  id: string
  name: string
  type: string
  description: string
  premium: boolean
  preview: FxPreviewKind
  categories: FxCategory[]
  params: FxParamDef[]
}

function param(
  key: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  defaultValue: number,
  info: string,
): FxParamDef {
  return {
    key,
    label,
    unit,
    min,
    max,
    step,
    defaultValue,
    info,
    decimals: Number.isInteger(step) ? 0 : 1,
  }
}

const percent = (key: string, label: string, defaultValue: number, info: string) =>
  param(key, label, "%", 0, 100, 1, defaultValue, info)

const db = (key: string, label: string, defaultValue: number, info: string, min = -12, max = 12) =>
  param(key, label, "dB", min, max, 0.1, defaultValue, info)

export const FX_EFFECTS: FxEffectDef[] = [
  {
    id: "vocal-verb",
    name: "Vocal Verb",
    type: "Reverb",
    description: "Clean reverb for an uncolored ambiance.",
    premium: true,
    preview: "sliders",
    categories: ["Recommended", "Reverb"],
    params: [
      percent("size", "Size", 45, "The size of the room behind the reverb."),
      param("decay", "Decay", "s", 0.2, 8, 0.1, 1.8, "How long the reverb tail keeps ringing."),
      param("predelay", "Pre-Delay", "ms", 0, 200, 1, 24, "Delay before the reverb starts, which keeps the dry vocal clear."),
      percent("mix", "Mix", 28, "How much reverb is blended into the dry signal."),
    ],
  },
  {
    id: "shimmer",
    name: "Shimmer",
    type: "Reverb",
    description: "Ethereal reverb with modulation and smooth decay.",
    premium: true,
    preview: "fadersTeal",
    categories: ["Recommended", "Reverb", "Polish"],
    params: [
      param("decay", "Decay", "s", 0.5, 12, 0.1, 3.6, "Length of the shimmering tail."),
      percent("shimmer", "Shimmer", 35, "How much upper-octave shimmer rides on the tail."),
      percent("modulation", "Modulation", 40, "Slow movement inside the reverb tail."),
      percent("mix", "Mix", 25, "Balance between the dry voice and the shimmer."),
    ],
  },
  {
    id: "visual-eq",
    name: "Visual EQ",
    type: "Equalizer",
    description: "EQ with real-time spectrum visualizer.",
    premium: true,
    preview: "spectrum",
    categories: ["Recommended", "Equalizer"],
    params: [
      db("low", "Low", -1.5, "Boost or cut the low shelf."),
      db("mid", "Mid", 0, "Boost or cut the mid bell."),
      db("high", "High", 2, "Boost or cut the high shelf."),
      percent("air", "Air", 30, "Sparkle added above 10 kHz."),
    ],
  },
  {
    id: "multi-band-comp",
    name: "Multi-Band Comp",
    type: "Compressor",
    description: "Precise control over specific frequency ranges.",
    premium: true,
    preview: "knobs4",
    categories: ["Recommended", "Compressor"],
    params: [
      percent("low", "Low Band", 35, "How much the lows are compressed."),
      percent("mid", "Mid Band", 50, "How much the mids are compressed."),
      percent("high", "High Band", 40, "How much the highs are compressed."),
      param("threshold", "Threshold", "dB", -60, 0, 0.5, -18, "The level where compression starts."),
    ],
  },
  {
    id: "clean-limiter",
    name: "Clean Limiter",
    type: "Compressor",
    description: "Transparent limiter for studio-grade sound.",
    premium: true,
    preview: "limiter",
    categories: ["Recommended", "Compressor"],
    params: [
      param("ceiling", "Ceiling", "dB", -6, 0, 0.1, -0.3, "The loudest level that can leave the limiter."),
      param("release", "Release", "ms", 1, 500, 1, 60, "How quickly the limiter recovers after a peak."),
      percent("drive", "Drive", 20, "How hard the signal is pushed into the limiter."),
    ],
  },
  {
    id: "eq3-m",
    name: "EQ3-M",
    type: "Equalizer",
    description: "Equalizer with adjustable lows, mid and highs.",
    premium: false,
    preview: "knobs3",
    categories: ["Recommended", "Equalizer"],
    params: [
      db("low", "Low", -2, "Boost or cut the lows."),
      db("mid", "Mid", 0, "Boost or cut the mids."),
      db("high", "High", 1.5, "Boost or cut the highs."),
    ],
  },
  {
    id: "noise-gate",
    name: "Noise Gate",
    type: "Gate",
    description: "Removes quiet noise between phrases.",
    premium: false,
    preview: "gate",
    categories: ["Recommended", "Polish", "Gate"],
    params: [
      param("attack", "Attack", "ms", 0, 50, 1, 4, "How fast the gate opens when your voice passes the threshold."),
      param("release", "Release", "ms", 50, 1000, 1, 441, "How smoothly the gate closes after the sound fades."),
      param("threshold", "Threshold", "dB", -80, 0, 0.1, -46.3, "The level below which quiet sound is reduced."),
    ],
  },
  {
    id: "tape-sat",
    name: "Tape Saturation",
    type: "Polish",
    description: "Warm tape glue with a soft top end.",
    premium: true,
    preview: "fadersBeige",
    categories: ["Polish"],
    params: [
      percent("drive", "Drive", 32, "How hard the tape is pushed."),
      percent("warmth", "Warmth", 58, "Low-mid colour added by the tape."),
      percent("tone", "Tone", 50, "Balance between dark and bright tape tone."),
      percent("mix", "Mix", 100, "Blend between the clean and saturated signal."),
    ],
  },
  {
    id: "de-esser",
    name: "De-Esser",
    type: "Polish",
    description: "Tames harsh sibilance without dulling the air.",
    premium: false,
    preview: "knobs2",
    categories: ["Polish"],
    params: [
      param("frequency", "Frequency", "kHz", 4, 12, 0.1, 7.2, "Where the sibilance sits that gets tamed."),
      param("threshold", "Threshold", "dB", -60, 0, 0.5, -26, "The level where de-essing starts."),
      percent("amount", "Amount", 45, "How much the harsh “s” sounds are reduced."),
    ],
  },
  {
    id: "studio-comp",
    name: "Studio Comp",
    type: "Compressor",
    description: "Smooth levelling that keeps the vocal even.",
    premium: false,
    preview: "bars",
    categories: ["Compressor"],
    params: [
      param("threshold", "Threshold", "dB", -60, 0, 0.5, -22, "The level where compression starts."),
      param("ratio", "Ratio", ":1", 1, 20, 0.1, 3.5, "How strongly peaks above the threshold are reduced."),
      param("attack", "Attack", "ms", 0, 100, 1, 8, "How fast the compressor reacts."),
      param("release", "Release", "ms", 5, 500, 1, 90, "How quickly the compressor lets go."),
      param("makeup", "Makeup", "dB", 0, 12, 0.1, 2, "Output gain added back after compression."),
    ],
  },
  {
    id: "vocal-boost",
    name: "Vocal Boost",
    type: "One Knob",
    description: "One knob of studio sheen for any vocal.",
    premium: false,
    preview: "knob",
    categories: ["One Knobs"],
    params: [percent("amount", "Amount", 50, "How much lift and sheen is added.")],
  },
  {
    id: "magic-switch",
    name: "Magic Switch",
    type: "One Knob",
    description: "Instant polish with a single dial.",
    premium: true,
    preview: "tube",
    categories: ["One Knobs"],
    params: [percent("amount", "Amount", 40, "How much of the polish is applied.")],
  },
  {
    id: "exciter",
    name: "Exciter",
    type: "Polish",
    description: "Adds sparkle and definition to dull takes.",
    premium: false,
    preview: "strips",
    categories: ["Polish"],
    params: [
      percent("amount", "Amount", 35, "How much high-frequency sparkle is added."),
      percent("tone", "Tone", 60, "How bright the added sparkle is."),
    ],
  },
  {
    id: "british-amp",
    name: "British Stack",
    type: "Amp",
    description: "Classic British crunch with a tight low end.",
    premium: true,
    preview: "fadersBeige",
    categories: ["Amps"],
    params: [
      percent("gain", "Gain", 62, "How hard the amp is driven."),
      percent("bass", "Bass", 45, "Low end of the cabinet."),
      percent("mid", "Mid", 60, "Midrange growl of the amp."),
      percent("treble", "Treble", 55, "High end bite of the cabinet."),
      percent("drive", "Drive", 40, "Extra distortion in front of the amp."),
    ],
  },
  {
    id: "clean-tube",
    name: "Clean Tube",
    type: "Amp",
    description: "Clean tube warmth with a touch of breakup.",
    premium: false,
    preview: "tube",
    categories: ["Amps"],
    params: [
      percent("gain", "Gain", 38, "Input gain of the tube stage."),
      percent("tone", "Tone", 50, "Balance between dark and bright."),
      percent("drive", "Drive", 18, "How much tube breakup is added."),
    ],
  },
]

export const FX_EFFECT_BY_ID = new Map(FX_EFFECTS.map((effect) => [effect.id, effect]))

export function effectDef(effectId: string): FxEffectDef | undefined {
  return FX_EFFECT_BY_ID.get(effectId)
}

export interface FxChainItem {
  id: string
  effectId: string
  enabled: boolean
  params: Record<string, number>
}

export type FxTabId = "favorites" | "mine" | "new" | "recommended" | "trending"

export const FX_TABS: { id: FxTabId; label: string }[] = [
  { id: "favorites", label: "Favorites" },
  { id: "mine", label: "My Presets" },
  { id: "new", label: "New" },
  { id: "recommended", label: "Recommended" },
  { id: "trending", label: "Trending" },
]

export interface FxPreset {
  id: string
  name: string
  author: string
  cover: string
  /** 0-100 % intensity of the whole chain. */
  blend: number
  favorite: boolean
  /** Built here by the user, so it lives in My Presets and can be edited or deleted. */
  mine: boolean
  isNew: boolean
  /** Community tabs this preset is listed under. */
  tabs: ("recommended" | "trending")[]
  chain: FxChainItem[]
}

export interface FxLibrary {
  activePresetId: string
  presets: FxPreset[]
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

let idCounter = 0

export function newFxId(prefix: string): string {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`
}

export function snapFxParam(def: FxParamDef, value: number): number {
  const clamped = clamp(value, def.min, def.max)
  const stepped = def.min + Math.round((clamped - def.min) / def.step) * def.step
  return Number(clamp(stepped, def.min, def.max).toFixed(3))
}

export function fxDecimals(def: FxParamDef): number {
  return def.decimals ?? (Number.isInteger(def.step) ? 0 : 1)
}

export function formatFxValue(def: FxParamDef, value: number): string {
  return `${value.toFixed(fxDecimals(def))} ${def.unit}`
}

function buildItem(effectId: string, id: string, overrides: Record<string, number> = {}, enabled = true): FxChainItem {
  const def = effectDef(effectId)
  const params: Record<string, number> = {}
  for (const item of def?.params ?? []) {
    params[item.key] = snapFxParam(item, overrides[item.key] ?? item.defaultValue)
  }
  return { id, effectId, enabled, params }
}

export function createChainItem(effectId: string, overrides: Record<string, number> = {}, enabled = true): FxChainItem {
  return buildItem(effectId, newFxId(effectId), overrides, enabled)
}

type ChainSeed = [effectId: string, overrides?: Record<string, number>, enabled?: boolean]

function seedChain(presetId: string, seeds: ChainSeed[]): FxChainItem[] {
  const seen = new Map<string, number>()
  return seeds.map(([effectId, overrides, enabled]) => {
    const count = (seen.get(effectId) ?? 0) + 1
    seen.set(effectId, count)
    return buildItem(effectId, `${presetId}-${effectId}${count > 1 ? `-${count}` : ""}`, overrides, enabled ?? true)
  })
}

function seedPreset(
  id: string,
  preset: Omit<FxPreset, "id" | "chain" | "favorite" | "isNew"> & { favorite?: boolean; isNew?: boolean },
  seeds: ChainSeed[],
): FxPreset {
  return {
    ...preset,
    id,
    favorite: preset.favorite ?? false,
    isNew: preset.isNew ?? false,
    chain: seedChain(id, seeds),
  }
}

const GATE: ChainSeed = ["noise-gate"]
const VERB: ChainSeed = ["vocal-verb"]
const SHIMMER: ChainSeed = ["shimmer"]
const EQ3: ChainSeed = ["eq3-m"]
const COMP: ChainSeed = ["multi-band-comp"]

export const DEFAULT_FX_LIBRARY: FxLibrary = {
  activePresetId: "looks-can-kill",
  presets: [
    seedPreset(
      "looks-can-kill",
      {
        name: "Looks can kill",
        author: "@melody_uoi",
        cover: "/presets/looks-can-kill.jpg",
        blend: 100,
        mine: true,
        tabs: ["recommended", "trending"],
      },
      [GATE, COMP, SHIMMER, EQ3, VERB, ["tape-sat"]],
    ),
    seedPreset(
      "hypevox",
      {
        name: "HypeVox rq4p unme",
        author: "@melody_uoi",
        cover: "/presets/hypevox.jpg",
        blend: 80,
        mine: true,
        tabs: [],
      },
      [GATE, VERB, ["vocal-boost"], SHIMMER],
    ),
    seedPreset(
      "west-dubai",
      {
        name: "West Dubai Preset (main)",
        author: "@dubaiaudio",
        cover: "/presets/west-dubai.jpg",
        blend: 100,
        mine: false,
        isNew: true,
        tabs: ["recommended"],
      },
      [GATE, EQ3, VERB, ["studio-comp"], ["tape-sat"]],
    ),
    seedPreset(
      "quevedo",
      {
        name: "Quevedo Preset (main)",
        author: "@quevedo.fx",
        cover: "/presets/quevedo.jpg",
        blend: 100,
        mine: false,
        isNew: true,
        tabs: [],
      },
      [GATE, EQ3, COMP, VERB],
    ),
    seedPreset(
      "rnb",
      {
        name: "R&B",
        author: "@rnb.kit",
        cover: "/presets/rnb.jpg",
        blend: 90,
        mine: false,
        isNew: true,
        tabs: ["recommended", "trending"],
      },
      [GATE, ["de-esser"], VERB, EQ3],
    ),
    seedPreset(
      "saucedo",
      {
        name: "Saucedo MX To",
        author: "@saucedo.audio",
        cover: "/presets/saucedo.jpg",
        blend: 100,
        mine: false,
        isNew: true,
        tabs: [],
      },
      [GATE, ["studio-comp"], ["exciter"], VERB],
    ),
    seedPreset(
      "ih8ithere",
      {
        name: "IH8ITHERE PRESET",
        author: "@ih8ithere",
        cover: "/presets/ih8ithere.jpg",
        blend: 100,
        mine: false,
        isNew: true,
        tabs: ["trending"],
      },
      [GATE, ["tape-sat"], SHIMMER, ["clean-limiter"]],
    ),
    seedPreset(
      "phone-mic",
      {
        name: "Phone Mic",
        author: "@phonemic",
        cover: "/presets/phone-mic.jpg",
        blend: 85,
        mine: false,
        isNew: true,
        favorite: true,
        tabs: ["recommended", "trending"],
      },
      [GATE, EQ3, ["tape-sat"], VERB],
    ),
  ],
}

export function activePresetOf(library: FxLibrary): FxPreset {
  return library.presets.find((preset) => preset.id === library.activePresetId) ?? library.presets[0]
}

export function presetsForTab(library: FxLibrary, tab: FxTabId): FxPreset[] {
  switch (tab) {
    case "favorites":
      return library.presets.filter((preset) => preset.favorite)
    case "mine":
      return library.presets.filter((preset) => preset.mine)
    case "new":
      return library.presets.filter((preset) => preset.isNew)
    case "recommended":
      return library.presets.filter((preset) => preset.tabs.includes("recommended"))
    case "trending":
      return library.presets.filter((preset) => preset.tabs.includes("trending"))
  }
}

export function updatePreset(
  library: FxLibrary,
  id: string,
  update: (preset: FxPreset) => FxPreset,
): FxLibrary {
  let changed = false
  const presets = library.presets.map((preset) => {
    if (preset.id !== id) return preset
    const next = update(preset)
    if (next !== preset) changed = true
    return next
  })
  return changed ? { ...library, presets } : library
}

export function selectPresetIn(library: FxLibrary, id: string): FxLibrary {
  if (library.activePresetId === id || !library.presets.some((preset) => preset.id === id)) return library
  return { ...library, activePresetId: id }
}

export function setPresetBlend(library: FxLibrary, id: string, blend: number): FxLibrary {
  const next = clamp(Math.round(blend), 0, 100)
  return updatePreset(library, id, (preset) => (preset.blend === next ? preset : { ...preset, blend: next }))
}

export function togglePresetFavorite(library: FxLibrary, id: string): FxLibrary {
  return updatePreset(library, id, (preset) => ({ ...preset, favorite: !preset.favorite }))
}

function normalizeAuthor(author: string): string {
  const cleaned = author.trim().replace(/^@+/, "").replace(/\s+/g, "_").slice(0, 24)
  return `@${cleaned || "you"}`
}

function normalizeCover(cover: string): string {
  return (FX_COVER_CHOICES as readonly string[]).includes(cover) ? cover : DEFAULT_PRESET_COVER
}

export function updatePresetDetails(
  library: FxLibrary,
  id: string,
  details: { name: string; author: string; cover: string },
): FxLibrary {
  const name = details.name.trim().slice(0, 48) || "Untitled preset"
  const author = normalizeAuthor(details.author)
  const cover = normalizeCover(details.cover)
  return updatePreset(library, id, (preset) =>
    preset.name === name && preset.author === author && preset.cover === cover
      ? preset
      : { ...preset, name, author, cover },
  )
}

function cloneChain(chain: FxChainItem[]): FxChainItem[] {
  return chain.map((item) => ({ ...item, id: newFxId(item.effectId), params: { ...item.params } }))
}

function insertAfterPreset(library: FxLibrary, afterId: string, preset: FxPreset): FxLibrary {
  const index = library.presets.findIndex((item) => item.id === afterId)
  const presets = [...library.presets]
  if (index === -1) presets.unshift(preset)
  else presets.splice(index + 1, 0, preset)
  return { activePresetId: preset.id, presets }
}

export function duplicatePresetIn(library: FxLibrary, id: string): { library: FxLibrary; copy: FxPreset } | null {
  const source = library.presets.find((preset) => preset.id === id)
  if (!source) return null
  const copy: FxPreset = {
    ...source,
    id: newFxId("fx"),
    name: `${source.name.slice(0, 40)} copy`,
    author: OWN_AUTHOR,
    favorite: false,
    isNew: false,
    mine: true,
    tabs: [],
    chain: cloneChain(source.chain),
  }
  return { library: insertAfterPreset(library, id, copy), copy }
}

/** Community presets are copied into My Presets before their chain can be edited. */
export function ensureEditablePreset(
  library: FxLibrary,
  id: string,
): { library: FxLibrary; presetId: string; copied: boolean } {
  const source = library.presets.find((preset) => preset.id === id)
  if (!source) return { library, presetId: library.activePresetId, copied: false }
  if (source.mine) return { library, presetId: source.id, copied: false }
  const copy: FxPreset = {
    ...source,
    id: newFxId("fx"),
    name: `${source.name.slice(0, 40)} copy`,
    author: OWN_AUTHOR,
    favorite: false,
    isNew: false,
    mine: true,
    tabs: [],
    chain: cloneChain(source.chain),
  }
  return { library: insertAfterPreset(library, source.id, copy), presetId: copy.id, copied: true }
}

export function deletePresetsIn(library: FxLibrary, ids: string[]): FxLibrary {
  const doomed = new Set(ids)
  const presets = library.presets.filter((preset) => !preset.mine || !doomed.has(preset.id))
  if (presets.length === library.presets.length) return library
  const activePresetId = presets.some((preset) => preset.id === library.activePresetId)
    ? library.activePresetId
    : (presets.find((preset) => preset.mine)?.id ?? presets[0].id)
  return { activePresetId, presets }
}

export function addPresetToLibrary(library: FxLibrary, preset: FxPreset, select = true): FxLibrary {
  return {
    activePresetId: select ? preset.id : library.activePresetId,
    presets: [preset, ...library.presets],
  }
}

export function setChainParam(
  library: FxLibrary,
  presetId: string,
  itemId: string,
  key: string,
  value: number,
): FxLibrary {
  return updatePreset(library, presetId, (preset) => {
    let changed = false
    const chain = preset.chain.map((item) => {
      if (item.id !== itemId) return item
      const def = effectDef(item.effectId)?.params.find((candidate) => candidate.key === key)
      if (!def) return item
      const next = snapFxParam(def, value)
      if (item.params[key] === next) return item
      changed = true
      return { ...item, params: { ...item.params, [key]: next } }
    })
    return changed ? { ...preset, chain } : preset
  })
}

export function toggleChainItem(library: FxLibrary, presetId: string, itemId: string): FxLibrary {
  return updatePreset(library, presetId, (preset) => ({
    ...preset,
    chain: preset.chain.map((item) => (item.id === itemId ? { ...item, enabled: !item.enabled } : item)),
  }))
}

export function addChainItem(
  library: FxLibrary,
  presetId: string,
  effectId: string,
): { library: FxLibrary; itemId: string | null } {
  if (!effectDef(effectId)) return { library, itemId: null }
  const item = createChainItem(effectId)
  const next = updatePreset(library, presetId, (preset) => ({ ...preset, chain: [...preset.chain, item] }))
  return next === library ? { library, itemId: null } : { library: next, itemId: item.id }
}

export function removeChainItem(library: FxLibrary, presetId: string, itemId: string): FxLibrary {
  return updatePreset(library, presetId, (preset) => {
    const chain = preset.chain.filter((item) => item.id !== itemId)
    return chain.length === preset.chain.length ? preset : { ...preset, chain }
  })
}

export function createBlankPreset(): FxPreset {
  return {
    id: newFxId("fx"),
    name: "Untitled preset",
    author: OWN_AUTHOR,
    cover: DEFAULT_PRESET_COVER,
    blend: 100,
    favorite: false,
    mine: true,
    isNew: false,
    tabs: [],
    chain: [],
  }
}

type ChainDraft = { chain: FxChainItem[]; blend: number }

function draftFind(draft: ChainDraft, effectId: string): FxChainItem | undefined {
  return draft.chain.find((item) => item.effectId === effectId)
}

function draftEnsure(draft: ChainDraft, effectId: string): FxChainItem {
  const existing = draftFind(draft, effectId)
  if (existing) {
    existing.enabled = true
    return existing
  }
  const item = createChainItem(effectId)
  draft.chain.push(item)
  return item
}

function draftBump(draft: ChainDraft, effectId: string, params: Record<string, number>): void {
  const item = draftEnsure(draft, effectId)
  for (const [key, delta] of Object.entries(params)) {
    const def = effectDef(effectId)?.params.find((candidate) => candidate.key === key)
    if (!def) continue
    const current = item.params[key] ?? def.defaultValue
    item.params[key] = snapFxParam(def, current + delta)
  }
}

const PROMPT_RULES: { pattern: RegExp; apply: (draft: ChainDraft) => void }[] = [
  {
    pattern: /\b(less|no|reduce|without|remove|cut)\s+(reverb|wet|space)\b/i,
    apply: (draft) => {
      const verb = draftFind(draft, "vocal-verb")
      if (verb) draftBump(draft, "vocal-verb", { mix: -15 })
      const shimmer = draftFind(draft, "shimmer")
      if (shimmer) draftBump(draft, "shimmer", { mix: -10 })
    },
  },
  {
    pattern: /\b(reverb|hall|space|spacious|wet|room|cathedral|ambient)\b/i,
    apply: (draft) => draftBump(draft, "vocal-verb", { mix: 18, size: 15, decay: 0.6 }),
  },
  {
    pattern: /\b(shimmer|ethereal|dreamy|angelic|heavenly)\b/i,
    apply: (draft) => draftBump(draft, "shimmer", { shimmer: 20, mix: 12 }),
  },
  {
    pattern: /\b(bright|brighter|air|airy|sparkle|sparkly|crisp|shiny|open)\b/i,
    apply: (draft) => {
      draftBump(draft, "eq3-m", { high: 3, low: -1 })
      draftBump(draft, "exciter", { amount: 15 })
    },
  },
  {
    pattern: /\b(warm|warmer|warmth|body|fuller|full|thick|round|rounder|analog|tape)\b/i,
    apply: (draft) => {
      draftBump(draft, "tape-sat", { warmth: 12, drive: 8 })
      draftBump(draft, "eq3-m", { low: 2, high: -1.5 })
    },
  },
  {
    pattern: /\b(noise|noisy|hiss|hum|gate|clean\s?up|silence|background)\b/i,
    apply: (draft) => draftBump(draft, "noise-gate", { threshold: -6, release: -60 }),
  },
  {
    pattern: /\b(de-?ess\w*|sibilant|sibilance|harsh|harshness|ess|tame)\b/i,
    apply: (draft) => draftBump(draft, "de-esser", { amount: 12, threshold: -5 }),
  },
  {
    pattern: /\b(limit|limiter|peaks|clipping)\b/i,
    apply: (draft) => draftBump(draft, "clean-limiter", { drive: 15, ceiling: -0.5 }),
  },
  {
    pattern: /\b(loud|louder|punch|punchy|compress\w*|even|level|tight|tighten|glue|consistent)\b/i,
    apply: (draft) => draftBump(draft, "studio-comp", { threshold: -5, ratio: 1.2, makeup: 2 }),
  },
  {
    pattern: /\b(subtle|softer|soft|gentle|less|lighter|light|mild)\b/i,
    apply: (draft) => {
      draft.blend = clamp(Math.round(draft.blend - 20), 0, 100)
    },
  },
  {
    pattern: /\b(more|max|maxed|crank\w*|heavier|stronger|aggressive|pushed|extreme|intense)\b/i,
    apply: (draft) => {
      draft.blend = clamp(Math.round(draft.blend + 20), 0, 100)
    },
  },
]

function applyPromptRules(draft: ChainDraft, prompt: string): boolean {
  let matched = false
  for (const rule of PROMPT_RULES) {
    if (!rule.pattern.test(prompt)) continue
    rule.apply(draft)
    matched = true
  }
  if (!matched) {
    draftBump(draft, "vocal-verb", { mix: 6 })
    draft.blend = clamp(draft.blend + 5, 0, 100)
  }
  return matched
}

export function refinePresetWithPrompt(preset: FxPreset, prompt: string): FxPreset {
  const text = prompt.trim()
  if (!text) return preset
  const draft: ChainDraft = {
    chain: preset.chain.map((item) => ({ ...item, params: { ...item.params } })),
    blend: preset.blend,
  }
  applyPromptRules(draft, text)
  return { ...preset, chain: draft.chain, blend: draft.blend }
}

const GENRES: [RegExp, string][] = [
  [/\br\s*&\s*b\b|\brnb\b/i, "R&B"],
  [/\bhip\s*-?hop\b|\brap\b/i, "Hip-Hop"],
  [/\bpop\b/i, "Pop"],
  [/\brock\b/i, "Rock"],
  [/\bphonk\b/i, "Phonk"],
  [/\blo-?fi\b/i, "Lo-Fi"],
  [/\bjazz\b/i, "Jazz"],
  [/\bcountry\b/i, "Country"],
  [/\bpodcast\b|\bvoice\s*-?over\b|\bspeech\b|\baudiobook\b/i, "Spoken Word"],
  [/\bwhisper\w*/i, "Whisper"],
  [/\bphone\b/i, "Phone"],
  [/\bmovie\b|\btrailer\b|\bcinematic\b/i, "Cinematic"],
]

function presetNameFromPrompt(prompt: string): string {
  const text = prompt.trim()
  if (!text) return "AI Preset"
  for (const [pattern, genre] of GENRES) {
    if (pattern.test(text)) return `${genre} Vocal`
  }
  const words = text.split(/\s+/).filter(Boolean).slice(0, 3)
  const name = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")
  return (name.length < 20 ? `${name} Preset` : name).slice(0, 42)
}

export function generatePresetFromPrompt(prompt: string): FxPreset {
  const preset: FxPreset = {
    id: newFxId("fx"),
    name: presetNameFromPrompt(prompt),
    author: OWN_AUTHOR,
    cover: DEFAULT_PRESET_COVER,
    blend: 85,
    favorite: false,
    mine: true,
    isNew: false,
    tabs: [],
    chain: [createChainItem("noise-gate"), createChainItem("eq3-m"), createChainItem("vocal-verb")],
  }
  return refinePresetWithPrompt(preset, prompt)
}

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json)
  let binary = ""
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(token.length / 4) * 4, "=")
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function encodeSharedPreset(preset: FxPreset): string {
  const payload = {
    v: 1,
    n: preset.name,
    a: preset.author,
    c: preset.cover,
    b: preset.blend,
    x: preset.chain.map((item) => [item.effectId, item.enabled ? 1 : 0, item.params]),
  }
  return toBase64Url(JSON.stringify(payload))
}

function sanitizeParams(effectId: string, raw: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}
  for (const def of effectDef(effectId)?.params ?? []) {
    const value = source[def.key]
    out[def.key] = snapFxParam(def, typeof value === "number" && Number.isFinite(value) ? value : def.defaultValue)
  }
  return out
}

/** Parses a share link payload. Every field is untrusted, so each one is clamped or allow-listed. */
export function decodeSharedPreset(token: string): FxPreset | null {
  if (!token || token.length > 8000) return null
  try {
    const raw: unknown = JSON.parse(fromBase64Url(token))
    if (!raw || typeof raw !== "object") return null
    const payload = raw as Record<string, unknown>
    if (payload.v !== 1) return null
    const name = typeof payload.n === "string" ? payload.n.trim().slice(0, 48) || "Shared preset" : "Shared preset"
    const author = typeof payload.a === "string" ? normalizeAuthor(payload.a) : OWN_AUTHOR
    const cover = typeof payload.c === "string" ? normalizeCover(payload.c) : DEFAULT_PRESET_COVER
    const blend =
      typeof payload.b === "number" && Number.isFinite(payload.b) ? clamp(Math.round(payload.b), 0, 100) : 100
    const chain: FxChainItem[] = []
    if (Array.isArray(payload.x)) {
      for (const entry of payload.x.slice(0, 24)) {
        if (!Array.isArray(entry)) continue
        const [effectId, enabled, params] = entry as [unknown, unknown, unknown]
        if (typeof effectId !== "string" || !effectDef(effectId)) continue
        chain.push({
          id: newFxId(effectId),
          effectId,
          enabled: enabled !== 0 && enabled !== false,
          params: sanitizeParams(effectId, params),
        })
      }
    }
    return {
      id: newFxId("fx"),
      name,
      author,
      cover,
      blend,
      favorite: false,
      mine: true,
      isNew: false,
      tabs: [],
      chain,
    }
  } catch {
    return null
  }
}

function normalizeStoredPreset(raw: unknown): FxPreset | null {
  if (!raw || typeof raw !== "object") return null
  const value = raw as Record<string, unknown>
  if (typeof value.id !== "string" || !value.id) return null
  const chain: FxChainItem[] = []
  if (Array.isArray(value.chain)) {
    const usedIds = new Set<string>()
    for (const entry of value.chain.slice(0, 24)) {
      if (!entry || typeof entry !== "object") continue
      const item = entry as Record<string, unknown>
      if (typeof item.effectId !== "string" || !effectDef(item.effectId)) continue
      let id = typeof item.id === "string" && item.id ? item.id : newFxId(item.effectId)
      if (usedIds.has(id)) id = newFxId(item.effectId)
      usedIds.add(id)
      chain.push({
        id,
        effectId: item.effectId,
        enabled: item.enabled !== false,
        params: sanitizeParams(item.effectId, item.params),
      })
    }
  }
  const tabs = Array.isArray(value.tabs)
    ? value.tabs.filter((tab): tab is "recommended" | "trending" => tab === "recommended" || tab === "trending")
    : []
  return {
    id: value.id,
    name: typeof value.name === "string" ? value.name.trim().slice(0, 48) || "Untitled preset" : "Untitled preset",
    author: typeof value.author === "string" ? normalizeAuthor(value.author) : OWN_AUTHOR,
    cover: typeof value.cover === "string" ? normalizeCover(value.cover) : DEFAULT_PRESET_COVER,
    blend: typeof value.blend === "number" && Number.isFinite(value.blend) ? clamp(Math.round(value.blend), 0, 100) : 100,
    favorite: value.favorite === true,
    mine: value.mine === true,
    isNew: value.isNew === true,
    tabs,
    chain,
  }
}

/** Validates the preset library stored inside a saved studio project. */
export function normalizeFxLibrary(raw: unknown): FxLibrary | undefined {
  if (!raw || typeof raw !== "object") return undefined
  const value = raw as Record<string, unknown>
  if (!Array.isArray(value.presets)) return undefined
  const presets: FxPreset[] = []
  const used = new Set<string>()
  for (const entry of value.presets.slice(0, 200)) {
    const preset = normalizeStoredPreset(entry)
    if (!preset || used.has(preset.id)) continue
    used.add(preset.id)
    presets.push(preset)
  }
  if (presets.length === 0) return undefined
  const activePresetId =
    typeof value.activePresetId === "string" && presets.some((preset) => preset.id === value.activePresetId)
      ? value.activePresetId
      : presets[0].id
  return { activePresetId, presets }
}
