// src/lib/stats.ts — statistiques de visite anonymes (serveur uniquement), stockées dans Redis (Upstash via Vercel)
// Variables d'environnement : KV_REST_API_URL + KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
// Aucune donnée personnelle : pas d'IP, pas de cookie, identifiant de visiteur aléatoire compté en HyperLogLog.

type Cmd = Array<string | number>

const TTL_SECONDS = 60 * 60 * 24 * 40

function redisConfig() {
  const url = process.env["KV_REST_API_URL"] ?? process.env["UPSTASH_REDIS_REST_URL"]
  const token = process.env["KV_REST_API_TOKEN"] ?? process.env["UPSTASH_REDIS_REST_TOKEN"]
  return url && token ? { url: url.replace(/\/$/, ""), token } : null
}

export const statsConfigured = () => redisConfig() !== null

async function pipeline(cmds: Cmd[]): Promise<unknown[]> {
  const cfg = redisConfig()
  if (!cfg) return []
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(cmds),
    })
    if (!res.ok) {
      console.error("[stats] Redis a refusé la requête", res.status)
      return []
    }
    const data = (await res.json()) as Array<{ result?: unknown }>
    return data.map((d) => d.result)
  } catch (err) {
    console.error("[stats] Échec Redis", err)
    return []
  }
}

/** Date du jour à Paris, au format AAAA-MM-JJ (décalée de `offsetDays` jours) */
export function parisDay(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000)
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })
}

const k = (day: string, name: string) => `st:${day}:${name}`

export type HitEvent = {
  type: "view" | "leave"
  path: string
  vid?: string
  first?: boolean
  source?: string
  mobile?: boolean
  secs?: number
}

export async function recordHit(e: HitEvent) {
  const day = parisDay()
  const cmds: Cmd[] = []
  if (e.type === "view") {
    cmds.push(["INCR", k(day, "views")], ["HINCRBY", k(day, "pages"), e.path, 1])
    if (e.vid) cmds.push(["PFADD", k(day, "uv"), e.vid])
    if (e.first) {
      cmds.push(
        ["INCR", k(day, "visits")],
        ["HINCRBY", k(day, "src"), e.source || "Accès direct", 1],
        ["HINCRBY", k(day, "dev"), e.mobile ? "mobile" : "desktop", 1],
      )
    }
  } else if (e.secs && e.secs > 0) {
    cmds.push(["HINCRBY", k(day, "secs"), e.path, Math.round(e.secs)], ["HINCRBY", k(day, "timed"), e.path, 1])
  }
  if (cmds.length === 0) return
  for (const name of ["views", "pages", "uv", "visits", "src", "dev", "secs", "timed"]) cmds.push(["EXPIRE", k(day, name), TTL_SECONDS])
  await pipeline(cmds)
}

export async function recordAction(event: string) {
  const day = parisDay()
  await pipeline([["HINCRBY", k(day, "act"), event, 1], ["EXPIRE", k(day, "act"), TTL_SECONDS]])
}

const toNum = (v: unknown) => Number(v ?? 0) || 0
function hashToMap(v: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (Array.isArray(v)) for (let i = 0; i + 1 < v.length; i += 2) out[String(v[i])] = toNum(v[i + 1])
  return out
}

export type DayStats = {
  uniques: number
  visits: number
  views: number
  pages: Record<string, number>
  secs: Record<string, number>
  timed: Record<string, number>
  src: Record<string, number>
  dev: Record<string, number>
  act: Record<string, number>
}

export async function readDay(day: string): Promise<DayStats | null> {
  const r = await pipeline([
    ["PFCOUNT", k(day, "uv")],
    ["GET", k(day, "visits")],
    ["GET", k(day, "views")],
    ["HGETALL", k(day, "pages")],
    ["HGETALL", k(day, "secs")],
    ["HGETALL", k(day, "timed")],
    ["HGETALL", k(day, "src")],
    ["HGETALL", k(day, "dev")],
    ["HGETALL", k(day, "act")],
  ])
  if (r.length === 0) return null
  return {
    uniques: toNum(r[0]),
    visits: toNum(r[1]),
    views: toNum(r[2]),
    pages: hashToMap(r[3]),
    secs: hashToMap(r[4]),
    timed: hashToMap(r[5]),
    src: hashToMap(r[6]),
    dev: hashToMap(r[7]),
    act: hashToMap(r[8]),
  }
}

/** Lit plusieurs jours d'un coup : totaux additionnés, visiteurs uniques dédoublonnés entre les jours */
export async function readRange(days: string[]): Promise<DayStats | null> {
  const [perDay, union] = await Promise.all([
    Promise.all(days.map(readDay)),
    days.length > 1 ? pipeline([["PFCOUNT", ...days.map((d) => k(d, "uv"))]]) : Promise.resolve([]),
  ])
  if (perDay.some((d) => d === null)) return null
  const sum = (key: "pages" | "secs" | "timed" | "src" | "dev" | "act") => {
    const out: Record<string, number> = {}
    for (const d of perDay) for (const [name, n] of Object.entries(d![key])) out[name] = (out[name] ?? 0) + n
    return out
  }
  return {
    uniques: days.length > 1 ? toNum(union[0]) : perDay[0]!.uniques,
    visits: perDay.reduce((a, d) => a + d!.visits, 0),
    views: perDay.reduce((a, d) => a + d!.views, 0),
    pages: sum("pages"),
    secs: sum("secs"),
    timed: sum("timed"),
    src: sum("src"),
    dev: sum("dev"),
    act: sum("act"),
  }
}

export type Period = "today" | "yday" | "7d"

export const PERIOD_LABEL: Record<Period, string> = { today: "Aujourd'hui", yday: "Hier", "7d": "7 derniers jours" }

export const periodDays = (p: Period) => (p === "today" ? [parisDay()] : p === "yday" ? [parisDay(-1)] : Array.from({ length: 7 }, (_, i) => parisDay(-i)))

const duration = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`)
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Tableau de bord Telegram (HTML) pour une période, avec l'heure de mise à jour pour voir que « Actualiser » a joué */
export function buildDashboard(period: Period, s: DayStats) {
  const totalSecs = Object.values(s.secs).reduce((a, b) => a + b, 0)
  const totalTimed = Object.values(s.timed).reduce((a, b) => a + b, 0)

  const pages = Object.entries(s.pages).sort((a, b) => b[1] - a[1])
  const top = pages
    .slice(0, 10)
    .map(([path, n], i) => {
      const t = s.timed[path] ? ` · ⏱ ${duration((s.secs[path] ?? 0) / s.timed[path]!)}` : ""
      return `${i + 1}. ${esc(path)} : <b>${n}</b> vue${n > 1 ? "s" : ""}${t}`
    })
    .join("\n")

  const sources = Object.entries(s.src)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, n]) => `${esc(name)} (${n})`)
    .join(", ")

  const devTotal = (s.dev["mobile"] ?? 0) + (s.dev["desktop"] ?? 0)
  const device = devTotal > 0 ? `📱 ${Math.round(((s.dev["mobile"] ?? 0) / devTotal) * 100)} % · 💻 ${Math.round(((s.dev["desktop"] ?? 0) / devTotal) * 100)} %` : ""

  const actions = [
    s.act["phone_click"] ? `📞 ${s.act["phone_click"]} clic(s) sur le numéro` : "",
    s.act["urgence_call"] ? `🚨 ${s.act["urgence_call"]} appel(s) urgence` : "",
    s.act["rdv_confirmed"] ? `📅 ${s.act["rdv_confirmed"]} rendez-vous` : "",
  ].filter(Boolean)

  const acc = s.act["cookies_accept"] ?? 0
  const ref = s.act["cookies_refuse"] ?? 0
  const cookies = acc + ref > 0 ? `✅ <b>${acc}</b> accepté${acc > 1 ? "s" : ""} · ❌ <b>${ref}</b> refusé${ref > 1 ? "s" : ""} (${Math.round((acc / (acc + ref)) * 100)} % d'acceptation)` : ""

  const now = new Date().toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit", second: "2-digit" })
  const lines = [
    `📊 <b>TABLEAU DE BORD — ${PERIOD_LABEL[period].toUpperCase()}</b>`,
    "",
    `👥 Visiteurs : <b>${s.uniques}</b>`,
    `🔁 Visites : <b>${s.visits}</b>   📄 Pages vues : <b>${s.views}</b>`,
    `⏱ Temps moyen par page : <b>${totalTimed > 0 ? duration(totalSecs / totalTimed) : "—"}</b>`,
  ]
  if (device) lines.push(`Appareils : ${device}`)
  if (sources) lines.push(`Provenance : ${sources}`)
  lines.push("", top ? `<b>Pages visitées</b>\n${top}` : "Aucune visite enregistrée pour le moment.")
  if (actions.length) lines.push("", `<b>Actions</b>\n${actions.join("\n")}`)
  if (cookies) lines.push("", `<b>🍪 Bandeau cookies</b>\n${cookies}`)
  lines.push("", `🕒 Mis à jour à ${now}`)
  return lines.join("\n")
}
