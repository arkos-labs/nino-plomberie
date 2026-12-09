// src/lib/stats.ts — statistiques de visite anonymes (serveur uniquement), stockées dans Redis (Upstash via Vercel)
// Variables d'environnement : KV_REST_API_URL + KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN)
// Aucune donnée personnelle : pas d'IP, pas de cookie, identifiant de visiteur aléatoire compté en HyperLogLog.

import { formatLines } from "./notify"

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

const duration = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`)

/** Construit le message Telegram du récapitulatif de la journée */
export function buildRecap(day: string, today: DayStats, yesterday: DayStats | null) {
  const totalSecs = Object.values(today.secs).reduce((a, b) => a + b, 0)
  const totalTimed = Object.values(today.timed).reduce((a, b) => a + b, 0)
  const avg = totalTimed > 0 ? duration(totalSecs / totalTimed) : "—"

  const top = Object.entries(today.pages)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([path, n], i) => {
      const t = today.timed[path] ? ` · ${duration((today.secs[path] ?? 0) / today.timed[path]!)} en moyenne` : ""
      return `${i + 1}. ${path} : ${n} vue${n > 1 ? "s" : ""}${t}`
    })
    .join("\n")

  const sources = Object.entries(today.src)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([s, n]) => `${s} (${n})`)
    .join(", ")

  const devTotal = (today.dev["mobile"] ?? 0) + (today.dev["desktop"] ?? 0)
  const device = devTotal > 0 ? `📱 ${Math.round(((today.dev["mobile"] ?? 0) / devTotal) * 100)} % téléphone · 💻 ${Math.round(((today.dev["desktop"] ?? 0) / devTotal) * 100)} % ordinateur` : undefined

  const actions = [
    today.act["phone_click"] ? `📞 ${today.act["phone_click"]} clic(s) sur le numéro` : "",
    today.act["urgence_call"] ? `🚨 ${today.act["urgence_call"]} appel(s) urgence` : "",
    today.act["rdv_confirmed"] ? `📅 ${today.act["rdv_confirmed"]} rendez-vous` : "",
  ]
    .filter(Boolean)
    .join("\n")

  const label = new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
  return (
    formatLines(`📊 <b>RÉCAP DU ${label.toUpperCase()}</b>`, [
      ["Visiteurs uniques", yesterday ? `${today.uniques} (hier : ${yesterday.uniques})` : String(today.uniques)],
      ["Visites", String(today.visits)],
      ["Pages vues", String(today.views)],
      ["Temps moyen par page", avg],
      ["Appareils", device],
      ["Provenance", sources],
    ]) +
    (top ? `\n\n<b>Pages les plus vues</b>\n${top.replace(/&/g, "&amp;").replace(/</g, "&lt;")}` : "") +
    (actions ? `\n\n<b>Actions</b>\n${actions}` : "")
  )
}
