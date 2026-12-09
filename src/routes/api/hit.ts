// src/routes/api/hit.ts — reçoit les pages vues et le temps passé (anonyme) et les enregistre pour le récap Telegram
import { createFileRoute } from "@tanstack/react-router"
import { z } from "zod"
import { recordHit } from "../../lib/stats"

const HitSchema = z.object({
  type: z.enum(["view", "leave"]),
  path: z.string().min(1).max(150),
  vid: z.string().max(40).optional(),
  first: z.boolean().optional(),
  referrer: z.string().max(100).optional(),
  secs: z.number().min(0).max(7200).optional(),
})

function describeSource(referrer?: string) {
  if (!referrer) return "Accès direct"
  if (/google\./i.test(referrer)) return "Google"
  if (/facebook|instagram/i.test(referrer)) return "Facebook / Instagram"
  if (/bing\./i.test(referrer)) return "Bing"
  if (/ninoplomberie\.fr/i.test(referrer)) return "Accès direct"
  return referrer
}

export const Route = createFileRoute("/api/hit")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown
        try {
          body = await request.json()
        } catch {
          return new Response(null, { status: 400 })
        }
        const parsed = HitSchema.safeParse(body)
        if (!parsed.success) return new Response(null, { status: 422 })
        const d = parsed.data

        const ua = request.headers.get("user-agent") ?? ""
        if (/bot|crawl|spider|headless|lighthouse|preview|facebookexternalhit/i.test(ua)) return new Response(null, { status: 204 })
        if (!d.path.startsWith("/") || d.path.startsWith("/api/")) return new Response(null, { status: 204 })

        await recordHit({
          type: d.type,
          path: d.path.split(/[?#]/)[0] || "/",
          vid: d.vid,
          first: d.first,
          source: describeSource(d.referrer),
          mobile: /Mobi|Android|iPhone|iPad/i.test(ua),
          // Temps plafonné à 30 min par page pour ignorer les onglets oubliés
          secs: d.secs !== undefined ? Math.min(d.secs, 1800) : undefined,
        })
        return new Response(null, { status: 204 })
      },
    },
  },
})
