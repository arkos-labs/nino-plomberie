// src/routes/api/telegram-setup.ts — enregistre le webhook du bot Telegram (à ouvrir une fois après le déploiement)
// Sans danger : la route enregistre toujours la même adresse et le même secret ; elle ne reçoit aucun paramètre.
import { createFileRoute } from "@tanstack/react-router"
import { tgCall, webhookSecret } from "../../lib/notify"
import { SITE_URL } from "../../lib/site"

export const Route = createFileRoute("/api/telegram-setup")({
  server: {
    handlers: {
      GET: async () => {
        const secret = await webhookSecret()
        if (!secret) return new Response("TELEGRAM_BOT_TOKEN manquant", { status: 503 })

        const hook = await tgCall("setWebhook", {
          url: `${SITE_URL}/api/telegram`,
          secret_token: secret,
          allowed_updates: ["message", "callback_query"],
        })
        await tgCall("setMyCommands", { commands: [{ command: "stats", description: "Afficher le tableau de bord des visites" }] })

        return new Response(hook?.ok ? "Webhook enregistré" : `Échec de l'enregistrement (${hook?.status ?? "réseau"})`, { status: hook?.ok ? 200 : 502 })
      },
    },
  },
})
