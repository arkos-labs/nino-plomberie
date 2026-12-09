// src/lib/notify.ts — notifications Telegram vers Nino (serveur uniquement)
// Variables d'environnement : TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (une ou plusieurs, séparées par des virgules)

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Met en forme des lignes « libellé : valeur » (valeurs vides ignorées) */
export function formatLines(title: string, rows: Array<[string, string | undefined | null]>) {
  const body = rows
    .filter(([, v]) => v && String(v).trim())
    .map(([k, v]) => `<b>${esc(k)}</b> : ${esc(String(v))}`)
    .join("\n")
  return `${title}\n\n${body}`
}

/** Identifiants des conversations autorisées (TELEGRAM_CHAT_ID, séparés par des virgules) */
export const authorizedChats = () =>
  (process.env["TELEGRAM_CHAT_ID"] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)

/** Appelle une méthode de l'API Telegram Bot. Renvoie null si le bot n'est pas configuré ou en cas d'échec réseau. */
export async function tgCall(method: string, body: Record<string, unknown>): Promise<{ ok: boolean; status: number } | null> {
  const token = process.env["TELEGRAM_BOT_TOKEN"]
  if (!token) return null
  const base = process.env["TELEGRAM_API_BASE"] ?? "https://api.telegram.org"
  try {
    const res = await fetch(`${base}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    return { ok: res.ok, status: res.status }
  } catch (err) {
    console.error(`[notify] Échec de l'appel Telegram ${method}`, err)
    return null
  }
}

/** Empreinte stable dérivée du token du bot : sert de secret pour le webhook Telegram (aucune variable à ajouter). */
export async function webhookSecret(): Promise<string | null> {
  const token = process.env["TELEGRAM_BOT_TOKEN"]
  if (!token) return null
  const data = new TextEncoder().encode(`nino-webhook:${token}`)
  const hash = await crypto.subtle.digest("SHA-256", data)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

/** Envoie un message Telegram (HTML). Ne lève jamais d'erreur : une notification ne doit pas casser un formulaire. */
export async function notifyTelegram(html: string): Promise<boolean> {
  const token = process.env["TELEGRAM_BOT_TOKEN"]
  const base = process.env["TELEGRAM_API_BASE"] ?? "https://api.telegram.org"
  const chats = authorizedChats()
  if (!token || chats.length === 0) {
    console.log("[notify] Telegram non configuré — message :", html.replace(/<[^>]+>/g, ""))
    return false
  }
  try {
    const results = await Promise.all(
      chats.map((chat_id) =>
        fetch(`${base}/bot${token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id, text: html, parse_mode: "HTML", disable_web_page_preview: true }),
        }),
      ),
    )
    const ok = results.every((r) => r.ok)
    if (!ok) console.error("[notify] Telegram a refusé le message", results.map((r) => r.status))
    return ok
  } catch (err) {
    console.error("[notify] Échec d'envoi Telegram", err)
    return false
  }
}
