type ToolColor = { r: number; g: number; b: number; a: number }
type Params = {
  entries: string
  splitMode: "Per baris" | "Per kata"
  sheetName: string
  shape: "Kotak" | "Lingkaran" | "Kapsul"
  palette: "Emas kamus" | "Ungu muda" | "Abu-abu" | "Putih" | "Warna sendiri"
  background: ToolColor
  foreground: ToolColor
  fontFamily: string
  arabicSize: number
  meaningSize: number
  highlight: string
  highlightColor: ToolColor
  padding: number
  gap: number
  rowWidth: number
}
type Attachment = { version: 1; params: Params; state: unknown | null }
type RunMsg =
  | { type: 'action'; id: string; params: Partial<Params> }
  | { type: 'resize'; height: number }
  | { type: 'json-file'; name: string; text: string }
type ArabicToken = {
  text: string
  type?: string
  color?: unknown
  fill?: unknown
  border?: unknown
  warna?: unknown
}
type JsonSticker = {
  id?: unknown
  bg?: unknown
  warna?: unknown
  shape?: unknown
  circle?: unknown
  border?: unknown
  ind?: unknown
  eng?: unknown
  irab?: unknown
  ar?: unknown
}
type FontPair = { arabicFont: FontName; latinFont: FontName }

const TOOL_ID = "d1901aef-a306-47bb-8eeb-a9320332468f"
const DISPLAY_NAME = "Stiker Arab kamus"
const ATTACH_KEY = TOOL_ID + ':state'
const DEFAULTS: Params = {
  entries: "كِتَابٌ | Buku | Book\nقَلَمٌ | Pena | Pen\nعِلْمٌ | Ilmu | Knowledge",
  splitMode: "Per baris",
  sheetName: "Stiker Arab",
  shape: "Kotak",
  palette: "Emas kamus",
  background: { r: 0.71, g: 0.47, b: 0.063, a: 1 },
  foreground: { r: 1, g: 0.94, b: 0, a: 1 },
  fontFamily: "Inter",
  arabicSize: 27,
  meaningSize: 10,
  highlight: "",
  highlightColor: { r: 0.1, g: 1, b: 0.2, a: 1 },
  padding: 12,
  gap: 10,
  rowWidth: 900,
}

// Named colors used by out/final/Sxxx.json (rumah-lam-alur-2).
const NAMED_HEX: Record<string, Record<string, string>> = {
  font: { hitam: '#241C15', hijau: '#166534', merah: '#B91C1C', kuning: '#8A5A00' },
  fill: { kuning: '#F2C14E', hijau: '#79B473', merah: '#D1605E', putih: '#FFFFFF', coklat: '#C0885B' },
  bg: { coklat: '#E8CBAA', ungu: '#DCCEF5', abu: '#E5E7EB', putih: '#FFFFFF' },
  circle: { kuning: '#D9A21B', hijau: '#3F8F5E', merah: '#C0392B' },
}
const ARABIC_FONT_CANDIDATES = [
  'Amiri Quran', 'Scheherazade New', 'Noto Naskh Arabic',
  'Amiri', 'Noto Sans Arabic', 'Geeza Pro', 'Arial',
]

// Arabic text core, ported from python-sajad/alur_qac.py and figma-plugin/code.js.
const HARAKAT = '\u064B-\u065F\u0670\u06D6-\u06ED'
const TATWEEL = '\u0640'
const ZWJ = '\u200D'
const RE_MARKS_G = new RegExp('[' + HARAKAT + TATWEEL + ZWJ + ']', 'g')
const RE_AWAL_MARK = new RegExp('^[' + HARAKAT + ']')
const HURUF_PISAH = new Set([
  '\u0627', '\u0623', '\u0625', '\u0622', '\u0671',
  '\u062F', '\u0630', '\u0631', '\u0632', '\u0648',
  '\u0624', '\u0629', '\u0621',
])
const HURUF_TAK_DISAMBUNG = new Set(['\u0621'])

let latestParams: Params = DEFAULTS
let isExecuting = false
let pendingJson: { name: string; text: string } | null = null
let lastImportStatus = 'Pilih berkas out/final/Sxxx.json terlebih dahulu.'
const loadedFonts = new Set<string>()

function finiteNumber(value: unknown, fallback: number): number {
  const num = Number(value)
  return Number.isFinite(num) ? num : fallback
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function normalizeColor(value: unknown, fallback: ToolColor): ToolColor {
  if (typeof value !== 'object' || value === null) return fallback
  const obj = value as Partial<ToolColor>
  return {
    r: clamp(finiteNumber(obj.r, fallback.r), 0, 1),
    g: clamp(finiteNumber(obj.g, fallback.g), 0, 1),
    b: clamp(finiteNumber(obj.b, fallback.b), 0, 1),
    a: clamp(finiteNumber(obj.a, fallback.a), 0, 1),
  }
}

function normalizeParams(input: Partial<Params> | null | undefined): Params {
  const value = input ?? {}
  return {
    entries: typeof value.entries === 'string' ? value.entries : DEFAULTS.entries,
    splitMode: ["Per baris", "Per kata"].includes(String(value.splitMode)) ? (String(value.splitMode) as Params['splitMode']) : DEFAULTS.splitMode,
    sheetName: typeof value.sheetName === 'string' ? value.sheetName : DEFAULTS.sheetName,
    shape: ["Kotak", "Lingkaran", "Kapsul"].includes(String(value.shape)) ? (String(value.shape) as Params['shape']) : DEFAULTS.shape,
    palette: ["Emas kamus", "Ungu muda", "Abu-abu", "Putih", "Warna sendiri"].includes(String(value.palette)) ? (String(value.palette) as Params['palette']) : DEFAULTS.palette,
    background: normalizeColor(value.background, DEFAULTS.background),
    foreground: normalizeColor(value.foreground, DEFAULTS.foreground),
    fontFamily: typeof value.fontFamily === 'string' ? value.fontFamily : DEFAULTS.fontFamily,
    arabicSize: clamp(finiteNumber(value.arabicSize, DEFAULTS.arabicSize), 16, 120),
    meaningSize: clamp(finiteNumber(value.meaningSize, DEFAULTS.meaningSize), 8, 32),
    highlight: typeof value.highlight === 'string' ? value.highlight : DEFAULTS.highlight,
    highlightColor: normalizeColor(value.highlightColor, DEFAULTS.highlightColor),
    padding: clamp(finiteNumber(value.padding, DEFAULTS.padding), 4, 60),
    gap: clamp(finiteNumber(value.gap, DEFAULTS.gap), 0, 100),
    rowWidth: clamp(finiteNumber(value.rowWidth, DEFAULTS.rowWidth), 250, 3000),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hexToColor(value: string, fallback: ToolColor): ToolColor {
  const hex = value.trim().replace(/^#/, '')
  const expanded = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex
  if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(expanded)) return fallback
  const channel = (start: number, def: number) => {
    const parsed = Number.parseInt(expanded.slice(start, start + 2), 16)
    return Number.isFinite(parsed) ? parsed / 255 : def
  }
  return {
    r: clamp(channel(0, fallback.r), 0, 1),
    g: clamp(channel(2, fallback.g), 0, 1),
    b: clamp(channel(4, fallback.b), 0, 1),
    a: expanded.length >= 8 ? clamp(channel(6, fallback.a), 0, 1) : fallback.a,
  }
}

function namedColor(value: unknown, group: 'font' | 'fill' | 'bg' | 'circle', fallbackHex: string): ToolColor {
  const fallback = hexToColor(fallbackHex, { r: 0, g: 0, b: 0, a: 1 })
  if (typeof value !== 'string') return fallback
  const key = value.trim().toLowerCase()
  if (key.startsWith('#')) return hexToColor(key, fallback)
  const found = NAMED_HEX[group][key]
  return found ? hexToColor(found, fallback) : fallback
}

function stripArab(text: string): string {
  return text.replace(RE_MARKS_G, '')
}

/** NFC + buang ZWJ/tatweel + rapikan spasi, sesuai code.js lokal. */
function normalisasiArab(input: unknown): string {
  let text = String(input == null ? '' : input)
  try { text = text.normalize('NFC') } catch (_e) { /* abaikan */ }
  return text
    .replace(/\u200D/g, '')
    .replace(/\u0640/g, '')
    .replace(/[\t\r\n]+/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim()
}

function bisaNyambungKeKiri(text: string): boolean {
  const dasar = stripArab(text)
  return dasar.length > 0 && !HURUF_PISAH.has(dasar[dasar.length - 1])
}

function bisaNyambungDariKanan(text: string): boolean {
  const dasar = stripArab(text)
  return dasar.length > 0 && !HURUF_TAK_DISAMBUNG.has(dasar[0])
}

function perluSambung(ta: string, tb: string): boolean {
  return bisaNyambungKeKiri(ta) && bisaNyambungDariKanan(tb)
}

/**
 * Sisipkan ZWJ di batas token dalam SATU kata; tatweel hanya sebagai pembawa
 * harakat awal. Dihitung dari teks asli semua token dulu (aturan Python).
 */
function sambungTokens<T extends { text: string }>(tokens: readonly T[]): T[] {
  const asli = tokens.map(t => String(t.text == null ? '' : t.text).replace(/\u200D/g, ''))
  const n = asli.length
  const awal: string[] = new Array(n).fill('')
  const akhir: string[] = new Array(n).fill('')
  for (let i = 0; i < n - 1; i += 1) {
    const ta = asli[i] ?? ''
    const tb = asli[i + 1] ?? ''
    const bawa = RE_AWAL_MARK.test(tb)
    if (bawa) awal[i + 1] = TATWEEL
    if (perluSambung(ta, bawa ? TATWEEL + tb : tb)) {
      akhir[i] = ZWJ
      if (!bawa) awal[i + 1] = ZWJ
    }
  }
  return tokens.map((t, i) => ({ ...t, text: (awal[i] ?? '') + (asli[i] ?? '') + (akhir[i] ?? '') }))
}

async function ensureFont(fontName: FontName): Promise<void> {
  const key = JSON.stringify(fontName)
  if (loadedFonts.has(key)) return
  await figma.loadFontAsync(fontName)
  loadedFonts.add(key)
}

async function createAutoText(
  characters: string,
  fontName: FontName,
  fontSize: number,
  fills?: readonly Paint[],
): Promise<TextNode> {
  await ensureFont(fontName)
  const text = figma.createText()
  text.fontName = fontName
  text.fontSize = fontSize
  text.textAutoResize = 'WIDTH_AND_HEIGHT'
  text.characters = characters
  if (fills) text.fills = [...fills]
  return text
}

async function resolveFonts(familyInput: string, allowFallback: boolean): Promise<FontPair | null> {
  const available = await figma.listAvailableFontsAsync()
  const family = familyInput.trim() || 'Inter'
  const exact = available.filter(f => f.fontName.family.toLowerCase() === family.toLowerCase())
  let arabicFont: FontName | null = null
  if (exact.length > 0) {
    arabicFont = (exact.find(f => f.fontName.style === 'Regular') ?? exact[0]).fontName
  } else if (allowFallback) {
    for (const candidate of ARABIC_FONT_CANDIDATES) {
      const found = available.filter(f => f.fontName.family.toLowerCase() === candidate.toLowerCase())
      if (found.length > 0) {
        arabicFont = (found.find(f => f.fontName.style === 'Regular') ?? found[0]).fontName
        break
      }
    }
  }
  if (!arabicFont) return null
  const inter = available.filter(f => f.fontName.family === 'Inter')
  const latinFont: FontName = inter.find(f => f.fontName.style === 'Regular')?.fontName ?? { family: 'Arial', style: 'Regular' }
  await ensureFont(arabicFont)
  await ensureFont(latinFont)
  return { arabicFont, latinFont }
}

function placeNodeCentered(node: SceneNode, point: { x: number; y: number }): void {
  const positioned = node as SceneNode & { x: number; y: number; width: number; height: number }
  positioned.x = point.x - positioned.width / 2
  positioned.y = point.y - positioned.height / 2
}

function solidPaint(color: ToolColor): SolidPaint {
  return {
    type: 'SOLID',
    color: { r: color.r, g: color.g, b: color.b },
    opacity: color.a,
  }
}

function htmlEscapeAttribute(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

function colorToHex(color: ToolColor): string {
  const channel = (value: number) => Math.round(clamp(value, 0, 1) * 255).toString(16).padStart(2, '0').toUpperCase()
  return '#' + channel(color.r) + channel(color.g) + channel(color.b) + channel(color.a)
}

function uniqueSceneNodes(nodes: readonly SceneNode[]): SceneNode[] {
  return [...new Set(nodes)].filter(node => !node.removed)
}

function attachRelaunch(nodes: readonly SceneNode[]): void {
  const unique = uniqueSceneNodes(nodes)
  if (unique.length > 0) {
    for (const node of unique) node.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
  } else {
    figma.root.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
  }
}

function singleSelectedTarget(): SceneNode | null {
  const selection = figma.currentPage.selection
  return selection.length === 1 ? (selection[0] ?? null) : null
}

// Plugin generatif tidak memiliki id plugin privat yang sah, jadi state disimpan
// memakai shared plugin data dengan namespace tetap milik plugin ini.
function readAttachment(node: SceneNode): Attachment | null {
  try {
    const parsed = JSON.parse(node.getSharedPluginData(TOOL_ID, ATTACH_KEY)) as Partial<Attachment>
    if (parsed?.version !== 1) return null
    return { version: 1, params: normalizeParams(parsed.params), state: (parsed.state ?? null) as unknown | null }
  } catch (_e) {
    return null
  }
}

function writeAttachment(node: SceneNode, params: Params, state: unknown | null): void {
  node.setSharedPluginData(TOOL_ID, ATTACH_KEY, JSON.stringify({ version: 1, params, state }))
}

function layoutSheet(sheet: FrameNode, cards: readonly FrameNode[], gap: number, rowWidth: number): void {
  const sheetWidth = Math.max(rowWidth, ...cards.map(card => card.width))
  let right = sheetWidth
  let y = 0
  let rowH = 0
  for (const card of cards) {
    if (right < card.width && right < sheetWidth) {
      y += rowH + gap
      right = sheetWidth
      rowH = 0
    }
    card.x = right - card.width
    card.y = y
    right -= card.width + gap
    rowH = Math.max(rowH, card.height)
  }
  sheet.resize(sheetWidth, Math.max(1, y + rowH))
}

function status_build(_selection: readonly SceneNode[], enabled: boolean): string {
  return enabled ? "Ayat & arti: tempel dari sumber tepercaya. Maks. 150 stiker." : ""
}

function status_import(_selection: readonly SceneNode[], _enabled: boolean): string {
  return lastImportStatus
}

function evaluateEnabled_build(_selection: readonly SceneNode[]): boolean {
  return !isExecuting
}

function evaluateEnabled_import(_selection: readonly SceneNode[]): boolean {
  return !isExecuting && pendingJson !== null
}

function actionTarget_build(): SceneNode | null {
  return null
}

async function action_build(params: Params, target: SceneNode | null, _previousState: unknown | null): Promise<{ affectedNodes: SceneNode[]; state: unknown | null }> {
  const affectedNodes: SceneNode[] = target != null ? [target] : []
  if (params.entries.length > 20000) {
    figma.notify('Teks melebihi 20.000 karakter. Bagi menjadi beberapa lembar agar ayat tidak terpotong.')
    return { affectedNodes, state: null }
  }
  const input = params.entries
  if (!input.trim()) {
    figma.notify('Masukkan teks Arab terlebih dahulu.')
    return { affectedNodes, state: null }
  }
  const lines = input.split(/\r?\n/).filter(line => line.trim().length > 0)
  const records: { arabic: string; id: string; en: string }[] = []
  for (const line of lines) {
    const parts = line.split('|')
    const arabic = normalisasiArab(parts[0] ?? '')
    if (!arabic) continue
    if (params.splitMode === 'Per kata') {
      for (const word of arabic.split(/\s+/)) {
        if (records.length >= 150) break
        const bersih = normalisasiArab(word)
        if (bersih) records.push({ arabic: sambungTokens([{ text: bersih }])[0]?.text ?? bersih, id: '', en: '' })
      }
    } else if (records.length < 150) {
      records.push({ arabic, id: normalisasiArab(parts[1] ?? ''), en: normalisasiArab(parts[2] ?? '') })
    }
    if (records.length >= 150) break
  }
  if (records.length === 0) {
    figma.notify('Tidak ada teks yang dapat dibuat.')
    return { affectedNodes, state: null }
  }
  const size = Math.max(16, Math.min(120, params.arabicSize))
  const meaning = Math.max(8, Math.min(32, params.meaningSize))
  const pad = Math.max(4, Math.min(60, params.padding))
  const gap = Math.max(0, Math.min(100, params.gap))
  const rowWidth = Math.max(250, Math.min(3000, params.rowWidth))
  const fonts = await resolveFonts(params.fontFamily, false)
  if (!fonts) {
    figma.notify('Font ' + params.fontFamily + ' tidak tersedia. Pilih font Arab yang tersedia, misalnya Inter atau Noto Naskh Arabic.')
    return { affectedNodes, state: null }
  }
  let bg = params.background
  let fg = params.foreground
  const black = { r: 0, g: 0, b: 0, a: 1 }
  if (params.palette === 'Emas kamus') { bg = { r: 0.71, g: 0.47, b: 0.063, a: 1 }; fg = { r: 1, g: 0.94, b: 0, a: 1 } }
  if (params.palette === 'Ungu muda') { bg = { r: 0.88, g: 0.74, b: 0.92, a: 1 }; fg = black }
  if (params.palette === 'Abu-abu') { bg = { r: 0.65, g: 0.65, b: 0.65, a: 1 }; fg = black }
  if (params.palette === 'Putih') { bg = { r: 1, g: 1, b: 1, a: 1 }; fg = black }
  const luminance = 0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b
  const meaningPaint = solidPaint(luminance < 0.3 ? { r: 1, g: 1, b: 1, a: 1 } : black)
  const sheet = figma.createFrame()
  sheet.name = params.sheetName.trim().slice(0, 120) || 'Stiker Arab'
  sheet.fills = []
  sheet.clipsContent = false
  const cards: FrameNode[] = []
  for (const record of records) {
    const card = figma.createFrame()
    card.name = record.arabic.slice(0, 100)
    card.fills = [solidPaint(bg)]
    card.clipsContent = false
    sheet.appendChild(card)
    const top = record.id ? await createAutoText(record.id, fonts.latinFont, meaning, [meaningPaint]) : null
    const text = await createAutoText(record.arabic, fonts.arabicFont, size, [solidPaint(fg)])
    text.name = 'Arab — ' + record.arabic.slice(0, 60)
    text.textAlignHorizontal = 'CENTER'
    text.lineHeight = { unit: 'PERCENT', value: 170 }
    text.letterSpacing = { unit: 'PIXELS', value: 0 }
    const bottom = record.en ? await createAutoText(record.en, fonts.latinFont, meaning, [meaningPaint]) : null
    const maxTextWidth = Math.max(60, rowWidth - pad * 4)
    for (const t of [top, text, bottom]) {
      if (!t) continue
      card.appendChild(t)
      t.textAlignHorizontal = 'CENTER'
      if (t.width > maxTextWidth) { t.resize(maxTextWidth, t.height); t.textAutoResize = 'HEIGHT' }
    }
    const needle = params.highlight
    if (needle.length > 0) {
      let cursor = 0
      for (let match = 0; match < 100; match += 1) {
        const index = record.arabic.indexOf(needle, cursor)
        if (index < 0) break
        text.setRangeFills(index, index + needle.length, [solidPaint(params.highlightColor)])
        cursor = index + needle.length
      }
    }
    const spacing = Math.max(3, meaning * 0.4)
    const contentW = Math.max(text.width, top?.width ?? 0, bottom?.width ?? 0)
    const contentH = text.height + (top ? top.height + spacing : 0) + (bottom ? bottom.height + spacing : 0)
    let w = contentW + pad * 2
    let h = Math.max(100, contentH + pad * 2)
    if (params.shape === 'Lingkaran') { w = Math.sqrt(w * w + h * h); h = w }
    if (params.shape === 'Kapsul') w = Math.max(w + h * 0.65, h)
    card.resize(w, h)
    card.cornerRadius = params.shape === 'Kotak' ? 0 : Math.min(w, h) / 2
    let y = (h - contentH) / 2
    for (const t of [top, text, bottom]) {
      if (!t) continue
      t.x = (w - t.width) / 2
      t.y = y
      y += t.height + spacing
    }
    cards.push(card)
  }
  layoutSheet(sheet, cards, gap, rowWidth)
  placeNodeCentered(sheet, figma.viewport.center)
  affectedNodes.push(sheet)
  figma.notify(String(cards.length) + ' stiker dibuat. Periksa kembali ayat, harakat, dan arti sebelum dicetak.' + (records.length === 150 ? ' Batas 150 stiker tercapai.' : ''))
  return { affectedNodes, state: null }
}

async function buildArabicRow(children: readonly SceneNode[]): Promise<FrameNode> {
  const row = figma.createFrame()
  row.name = 'Arab'
  row.fills = []
  row.clipsContent = false
  for (const child of children) row.appendChild(child)
  const width = children.reduce((sum, child) => sum + child.width, 0)
  const height = children.reduce((max, child) => Math.max(max, child.height), 0)
  row.resize(Math.max(1, width), Math.max(1, height))
  let cursor = 0
  for (const child of children) {
    child.x = width - cursor - child.width
    child.y = (height - child.height) / 2
    cursor += child.width
  }
  return row
}

async function createImportedCard(
  sticker: JsonSticker,
  fonts: FontPair,
  params: Params,
  pad: number,
  size: number,
  meaning: number,
): Promise<FrameNode | null> {
  const rawTokens = Array.isArray(sticker.ar) ? sticker.ar : []
  const tokens: ArabicToken[] = []
  for (const item of rawTokens) {
    if (!isRecord(item)) continue
    const text = normalisasiArab(item.text)
    if (!text) continue
    tokens.push({
      text,
      type: typeof item.type === 'string' ? item.type : 'text',
      color: item.color ?? item.warna,
      fill: item.fill ?? item.warna,
      border: item.border,
    })
  }
  if (tokens.length === 0) return null
  const joined = sambungTokens(tokens)
  const ink = namedColor(sticker.circle ?? 'hitam', 'font', '#241C15')
  const bgName = sticker.bg ?? sticker.warna ?? 'coklat'
  const bg = namedColor(bgName, 'bg', '#E8CBAA')
  const arChildren: SceneNode[] = []
  for (const token of joined) {
    const tokenInk = namedColor(token.color ?? 'hitam', 'font', '#241C15')
    if (token.type === 'pill') {
      const pill = figma.createFrame()
      pill.name = 'pill'
      pill.fills = [solidPaint(namedColor(token.fill ?? 'putih', 'fill', '#FFFFFF'))]
      pill.clipsContent = false
      pill.layoutMode = 'HORIZONTAL'
      pill.primaryAxisSizingMode = 'AUTO'
      pill.counterAxisSizingMode = 'AUTO'
      pill.primaryAxisAlignItems = 'CENTER'
      pill.counterAxisAlignItems = 'CENTER'
      pill.itemSpacing = 0
      pill.paddingTop = 5
      pill.paddingBottom = 5
      pill.paddingLeft = 1
      pill.paddingRight = 1
      pill.cornerRadius = 7
      if (token.border === 'putih' || (typeof token.fill === 'string' && token.fill.toLowerCase() === 'coklat')) {
        pill.strokes = [solidPaint(namedColor('putih', 'fill', '#FFFFFF'))]
        pill.strokeWeight = 1.5
        pill.strokeAlign = 'INSIDE'
      }
      const label = await createAutoText(token.text, fonts.arabicFont, size, [solidPaint(tokenInk)])
      pill.appendChild(label)
      arChildren.push(pill)
    } else {
      const label = await createAutoText(token.text, fonts.arabicFont, size, [solidPaint(tokenInk)])
      label.name = 'Arab — ' + token.text.slice(0, 60)
      label.textAlignHorizontal = 'CENTER'
      label.lineHeight = { unit: 'PERCENT', value: 170 }
      label.letterSpacing = { unit: 'PIXELS', value: 0 }
      arChildren.push(label)
    }
  }
  const maxTextWidth = Math.max(60, params.rowWidth - pad * 4)
  const rows: FrameNode[] = []
  let current: SceneNode[] = []
  let currentWidth = 0
  for (const child of arChildren) {
    if (current.length > 0 && currentWidth + child.width > maxTextWidth) {
      rows.push(await buildArabicRow(current))
      current = []
      currentWidth = 0
    }
    current.push(child)
    currentWidth += child.width
  }
  if (current.length > 0) rows.push(await buildArabicRow(current))
  const topText = typeof sticker.ind === 'string' ? normalisasiArab(sticker.ind) : ''
  const bottomText = typeof sticker.eng === 'string' ? normalisasiArab(sticker.eng) : ''
  const irabText = typeof sticker.irab === 'string' ? normalisasiArab(sticker.irab) : ''
  const meaningPaint = solidPaint(ink)
  const top = topText ? await createAutoText(topText, fonts.latinFont, meaning, [meaningPaint]) : null
  const bottom = bottomText ? await createAutoText(bottomText, fonts.latinFont, meaning, [meaningPaint]) : null
  const irab = irabText ? await createAutoText(irabText, fonts.latinFont, Math.max(8, meaning - 2), [meaningPaint]) : null
  const lines: SceneNode[] = [...rows, ...(top ? [top] : []), ...(bottom ? [bottom] : []), ...(irab ? [irab] : [])]
  for (const node of [top, bottom, irab]) {
    if (!node) continue
    node.textAlignHorizontal = 'CENTER'
    if (node.width > maxTextWidth) { node.resize(maxTextWidth, node.height); node.textAutoResize = 'HEIGHT' }
  }
  const spacing = Math.max(3, meaning * 0.4)
  const contentW = Math.max(...lines.map(node => node.width), 1)
  const contentH = lines.reduce((sum, node) => sum + node.height, 0) + spacing * Math.max(0, lines.length - 1)
  let w = contentW + pad * 2
  let h = Math.max(100, contentH + pad * 2)
  const shape = typeof sticker.shape === 'string' ? sticker.shape.toLowerCase() : ''
  if (shape === 'lingkaran') { w = Math.sqrt(w * w + h * h); h = w }
  if (shape === 'kapsul' || shape === 'daun') w = Math.max(w + h * 0.65, h)
  const card = figma.createFrame()
  card.name = (typeof sticker.id === 'string' ? sticker.id : tokenText(joined)).slice(0, 100)
  card.fills = [solidPaint(bg)]
  card.clipsContent = false
  const radius = shape === 'lingkaran' ? w / 2 : shape === 'kapsul' ? h / 2 : shape === 'daun' ? Math.min(w, h) / 3 : 0
  card.cornerRadius = radius
  if (sticker.circle) {
    card.strokes = [solidPaint(namedColor(sticker.circle, 'circle', '#D9A21B'))]
    card.strokeWeight = 3
    card.strokeAlign = 'INSIDE'
  } else if (sticker.border === 'putih') {
    card.strokes = [solidPaint(namedColor('putih', 'fill', '#FFFFFF'))]
    card.strokeWeight = 2
    card.strokeAlign = 'INSIDE'
  }
  card.resize(w, h)
  const ordered: SceneNode[] = [...(top ? [top] : []), ...rows, ...(bottom ? [bottom] : []), ...(irab ? [irab] : [])]
  let y = (h - contentH) / 2
  for (const node of ordered) {
    card.appendChild(node)
    node.x = (w - node.width) / 2
    node.y = y
    y += node.height + spacing
  }
  return card
}

function tokenText(tokens: readonly ArabicToken[]): string {
  return tokens.map(t => t.text).join(' ')
}

async function action_import(params: Params, notify: boolean): Promise<void> {
  if (pendingJson === null) {
    lastImportStatus = 'Pilih berkas out/final/Sxxx.json terlebih dahulu.'
    pushActionStates()
    return
  }
  const source = pendingJson
  const affectedNodes: SceneNode[] = []
  let created = 0
  let skipped = 0
  const reasons: string[] = []
  const remember = (label: string, reason: string) => {
    skipped += 1
    if (reasons.length < 6) reasons.push(label + ': ' + reason)
  }
  try {
    let parsed: unknown
    try {
      parsed = JSON.parse(source.text)
    } catch (_e) {
      lastImportStatus = 'Berkas ' + source.name + ' bukan JSON yang valid.'
      figma.notify(lastImportStatus, { error: true })
      pushActionStates()
      return
    }
    if (!isRecord(parsed) || parsed.skema !== 'rumah-lam-alur-2') {
      lastImportStatus = 'Skema tidak dikenali. Diperlukan skema "rumah-lam-alur-2".'
      figma.notify(lastImportStatus, { error: true })
      pushActionStates()
      return
    }
    if (!Array.isArray(parsed.stickers)) {
      lastImportStatus = 'Berkas tidak memuat array stickers[].'
      figma.notify(lastImportStatus, { error: true })
      pushActionStates()
      return
    }
    const stickers: JsonSticker[] = []
    for (const item of parsed.stickers) {
      if (isRecord(item)) stickers.push(item)
      else remember('kartu #' + (stickers.length + 1), 'bukan objek')
    }
    if (stickers.length === 0) {
      lastImportStatus = 'Tidak ada kartu yang dapat dibuat dari ' + source.name + '.'
      figma.notify(lastImportStatus, { error: true })
      pushActionStates()
      return
    }
    const overflow = Math.max(0, stickers.length - 150)
    if (overflow > 0) remember('batas', overflow + ' kartu dilewat (maks. 150)')
    const fonts = await resolveFonts(params.fontFamily, true)
    if (!fonts) {
      lastImportStatus = 'Font Arab tidak tersedia di Figma ini.'
      figma.notify(lastImportStatus, { error: true })
      pushActionStates()
      return
    }
    const pad = Math.max(4, Math.min(60, params.padding))
    const size = Math.max(16, Math.min(120, params.arabicSize))
    const meaning = Math.max(8, Math.min(32, params.meaningSize))
    const gap = Math.max(0, Math.min(100, params.gap))
    const rowWidth = Math.max(250, Math.min(3000, params.rowWidth))
    const sheet = figma.createFrame()
    sheet.name = params.sheetName.trim().slice(0, 120) || 'Stiker Arab'
    sheet.fills = []
    sheet.clipsContent = false
    const cards: FrameNode[] = []
    let totalChars = 0
    for (let i = 0; i < stickers.length && created < 150; i += 1) {
      const sticker = stickers[i]
      if (!sticker) continue
      const label = typeof sticker.id === 'string' && sticker.id ? sticker.id : 'kartu #' + (i + 1)
      if (!Array.isArray(sticker.ar) || sticker.ar.length === 0) {
        remember(label, 'ar[] kosong atau bukan array')
        continue
      }
      const arabicChars = sticker.ar.reduce((sum, token) => sum + (isRecord(token) ? normalisasiArab(token.text).length : 0), 0)
      if (totalChars + arabicChars > 20000) {
        remember(label, 'melebihi batas 20.000 karakter')
        break
      }
      const card = await createImportedCard(sticker, fonts, params, pad, size, meaning)
      if (!card) {
        remember(label, 'tidak ada token Arab yang valid')
        continue
      }
      sheet.appendChild(card)
      cards.push(card)
      totalChars += arabicChars
      created += 1
    }
    if (created === 0) {
      sheet.remove()
      lastImportStatus = '0 kartu dibuat; ' + skipped + ' dilewat' + (reasons.length > 0 ? ' (' + reasons.join('; ') + ')' : '') + '.'
      figma.notify(lastImportStatus, { error: true })
      pushActionStates()
      return
    }
    layoutSheet(sheet, cards, gap, rowWidth)
    placeNodeCentered(sheet, figma.viewport.center)
    affectedNodes.push(sheet)
    writeAttachment(sheet, params, { kind: 'json', name: source.name })
    attachRelaunch(affectedNodes)
    const extra = reasons.length > 6 ? '; +' + (skipped - 6) + ' lagi' : ''
    lastImportStatus = created + ' kartu dibuat, ' + skipped + ' dilewat' + (reasons.length > 0 ? ' (' + reasons.join('; ') + extra + ')' : '') + '. Periksa harakat dan arti sebelum dicetak.'
    pushActionStates()
    if (notify) {
      figma.currentPage.selection = affectedNodes
      figma.viewport.scrollAndZoomIntoView(affectedNodes)
      figma.notify(lastImportStatus)
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    lastImportStatus = 'Gagal membuat dari JSON: ' + message
    figma.notify(lastImportStatus, { error: true })
  } finally {
    pushActionStates()
  }
}

async function runAction_build(target: SceneNode | null, notify: boolean): Promise<void> {
  if (isExecuting) return
  isExecuting = true
  pushActionStates()
  try {
    const result = await action_build(latestParams, target, null)
    for (const output of result.affectedNodes) writeAttachment(output, latestParams, result.state)
    attachRelaunch(result.affectedNodes)
    pushActionStates()
    if (notify) {
      const created = result.affectedNodes.filter(node => node !== target)
      if (created.length > 0) {
        if (target == null) figma.currentPage.selection = created
        figma.viewport.scrollAndZoomIntoView(created)
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    figma.notify(message, { error: true })
  } finally {
    isExecuting = false
    pushActionStates()
  }
}

function pushActionStates(): void {
  const selection = figma.currentPage.selection
  const enabled_build = evaluateEnabled_build(selection)
  const enabled_import = evaluateEnabled_import(selection)
  figma.ui.postMessage({
    type: 'action-state',
    actions: {
      build: { enabled: enabled_build, label: "Buat stiker", status: status_build(selection, enabled_build) },
      import: { enabled: enabled_import, label: "Buat dari JSON", status: status_import(selection, enabled_import) },
    },
  })
}

function refreshSelection(): void {
  if (isExecuting) return
  const target = singleSelectedTarget()
  const attachment = target != null ? readAttachment(target) : null
  latestParams = attachment?.params ?? DEFAULTS
  figma.ui.postMessage({ type: 'params-change', params: latestParams })
  pushActionStates()
}

const initialTarget = singleSelectedTarget()
const initialAttachment = initialTarget != null ? readAttachment(initialTarget) : null
const initialParams: Params = initialAttachment?.params ?? DEFAULTS
latestParams = initialParams
let html = __html__
const restoreKeys: [string, string][] = [
  ['entries', String(initialParams.entries)],
  ['splitMode', String(initialParams.splitMode)],
  ['sheetName', String(initialParams.sheetName)],
  ['shape', String(initialParams.shape)],
  ['palette', String(initialParams.palette)],
  ['background', colorToHex(initialParams.background)],
  ['foreground', colorToHex(initialParams.foreground)],
  ['fontFamily', String(initialParams.fontFamily)],
  ['arabicSize', String(initialParams.arabicSize)],
  ['meaningSize', String(initialParams.meaningSize)],
  ['highlight', String(initialParams.highlight)],
  ['highlightColor', colorToHex(initialParams.highlightColor)],
  ['padding', String(initialParams.padding)],
  ['gap', String(initialParams.gap)],
  ['rowWidth', String(initialParams.rowWidth)],
]
for (const [id, value] of restoreKeys) {
  const pattern = new RegExp('(id="' + id + '"[^>]*\\bvalue=")[^"]*(")')
  html = html.replace(pattern, '$1' + htmlEscapeAttribute(value) + '$2')
}
figma.root.setRelaunchData({ [TOOL_ID]: DISPLAY_NAME })
figma.showUI(html, { width: 280, height: 320 })
pushActionStates()
figma.on('selectionchange', refreshSelection)

figma.ui.onmessage = async (msg: RunMsg) => {
  if (msg.type === 'resize') {
    figma.ui.resize(280, Math.max(48, Math.min(900, Math.round(msg.height))))
    return
  }
  if (msg.type === 'json-file') {
    pendingJson = { name: msg.name, text: msg.text }
    lastImportStatus = 'Berkas ' + msg.name + ' siap. Klik "Buat dari JSON".'
    pushActionStates()
    return
  }
  if (msg.type === 'action') {
    latestParams = normalizeParams(msg.params)
    if (msg.id === "build") {
      await runAction_build(actionTarget_build(), true)
      return
    }
    if (msg.id === "import") {
      if (isExecuting) return
      isExecuting = true
      pushActionStates()
      try {
        await action_import(latestParams, true)
      } finally {
        isExecuting = false
        pushActionStates()
      }
      return
    }
  }
}
