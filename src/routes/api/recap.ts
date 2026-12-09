// src/routes/api/recap.ts — récapitulatif quotidien des visites envoyé sur Telegram (appelé par le cron Vercel, cf. vercel.json)
// Protégé par CRON_SECRET : Vercel l'envoie automatiquement dans l'en-tête Authorization.
import { createFileRoute } from "@tanstack/react-router"
import { notifyTelegram } from "../../lib/notify"
import { buildRecap, parisDay, readDay, statsConfigured } from "../../lib/stats"

export const Route = createFileRoute("/api/recap")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secret = process.env["CRON_SECRET"]
        if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return new Response(null, { status: 401 })
        if (!statsConfigured()) return new Response("Stockage des statistiques non configuré", { status: 503 })

        const day = parisDay()
        const [today, yesterday] = await Promise.all([readDay(day), readDay(parisDay(-1))])
        if (!today) return new Response("Lecture impossible", { status: 502 })

        const sent = await notifyTelegram(buildRecap(day, today, yesterday))
        return new Response(sent ? "ok" : "Telegram a refusé le message", { status: sent ? 200 : 502 })
      },
    },
  },
})
