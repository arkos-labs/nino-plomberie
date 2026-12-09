// src/routes/api/telegram.ts — webhook du bot Telegram : tableau de bord des visites, à la demande
// Écrire n'importe quoi au bot (ou /stats) affiche le tableau de bord ; les boutons changent de période ou actualisent.
// Sécurité : Telegram renvoie le secret du webhook (dérivé du token du bot) et seules les conversations de TELEGRAM_CHAT_ID sont servies.
import { createFileRoute } from "@tanstack/react-router"
import { authorizedChats, tgCall, webhookSecret } from "../../lib/notify"
import { buildDashboard, PERIOD_LABEL, periodDays, readRange, statsConfigured, type Period } from "../../lib/stats"

type Update = {
  message?: { chat?: { id?: number } }
  callback_query?: { id: string; data?: string; message?: { message_id?: number; chat?: { id?: number } } }
}

const PERIODS: Period[] = ["today", "yday", "7d"]

function keyboard(current: Period) {
  return {
    inline_keyboard: [
      PERIODS.map((p) => ({ text: `${p === current ? "✔ " : ""}${PERIOD_LABEL[p]}`, callback_data: `p:${p}` })),
      [{ text: "🔄 Actualiser", callback_data: `p:${current}` }],
    ],
  }
}

async function render(period: Period) {
  if (!statsConfigured()) return "⚠️ Le stockage des statistiques n'est pas encore branché sur le site."
  const stats = await readRange(periodDays(period))
  return stats ? buildDashboard(period, stats) : "⚠️ Impossible de lire les statistiques pour le moment, réessaie dans un instant."
}

export const Route = createFileRoute("/api/telegram")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = await webhookSecret()
        if (!secret || request.headers.get("x-telegram-bot-api-secret-token") !== secret) return new Response(null, { status: 401 })

        let update: Update
        try {
          update = (await request.json()) as Update
        } catch {
          return new Response(null, { status: 400 })
        }

        const allowed = authorizedChats()
        const cb = update.callback_query
        const chatId = String(cb?.message?.chat?.id ?? update.message?.chat?.id ?? "")
        // Conversation non autorisée : on ne répond rien (le bot reste muet pour les inconnus)
        if (!chatId || !allowed.includes(chatId)) return new Response(null, { status: 200 })

        if (cb) {
          const period = PERIODS.find((p) => cb.data === `p:${p}`) ?? "today"
          const text = await render(period)
          await Promise.all([
            tgCall("editMessageText", {
              chat_id: chatId,
              message_id: cb.message?.message_id,
              text,
              parse_mode: "HTML",
              reply_markup: keyboard(period),
            }),
            tgCall("answerCallbackQuery", { callback_query_id: cb.id }),
          ])
        } else {
          await tgCall("sendMessage", {
            chat_id: chatId,
            text: await render("today"),
            parse_mode: "HTML",
            reply_markup: keyboard("today"),
          })
        }
        return new Response(null, { status: 200 })
      },
    },
  },
})
