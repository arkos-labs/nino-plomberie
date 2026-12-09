// src/components/PageTracker.tsx — mesure d'audience anonyme : pages vues + temps passé (onglet visible) → /api/hit
// Pas de cookie ni d'IP : un identifiant aléatoire stocké sur l'appareil sert uniquement à compter les visiteurs uniques.
// Pour ne pas compter ses propres visites : ouvrir une fois le site avec ?notrack dans l'adresse.
import { useEffect, useRef } from "react"
import { useRouterState } from "@tanstack/react-router"

function send(payload: Record<string, unknown>) {
  const body = JSON.stringify(payload)
  try {
    if (navigator.sendBeacon?.("/api/hit", new Blob([body], { type: "application/json" }))) return
  } catch {
    /* repli ci-dessous */
  }
  fetch("/api/hit", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {})
}

function visitorId() {
  try {
    let id = localStorage.getItem("nino-vid")
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36)
      localStorage.setItem("nino-vid", id)
    }
    return id
  } catch {
    return undefined
  }
}

function isFirstOfVisit() {
  try {
    if (sessionStorage.getItem("nino-visit")) return false
    sessionStorage.setItem("nino-visit", "1")
    return true
  } catch {
    return false
  }
}

function optedOut() {
  try {
    if (new URLSearchParams(window.location.search).has("notrack")) localStorage.setItem("nino-notrack", "1")
    return localStorage.getItem("nino-notrack") === "1"
  } catch {
    return false
  }
}

export function PageTracker() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  // Page en cours : chemin, secondes déjà cumulées, moment où l'onglet est redevenu visible
  const current = useRef<{ path: string; secs: number; since: number | null } | null>(null)

  const flush = () => {
    const c = current.current
    if (!c) return
    const secs = c.secs + (c.since !== null ? (Date.now() - c.since) / 1000 : 0)
    c.secs = 0
    c.since = null
    if (secs >= 1) send({ type: "leave", path: c.path, secs: Math.round(secs) })
  }

  useEffect(() => {
    if (optedOut()) return
    flush() // quitte la page précédente (navigation interne)
    current.current = { path: pathname, secs: 0, since: document.visibilityState === "visible" ? Date.now() : null }
    send({
      type: "view",
      path: pathname,
      vid: visitorId(),
      first: isFirstOfVisit(),
      referrer: (() => {
        try {
          return document.referrer ? new URL(document.referrer).hostname : ""
        } catch {
          return ""
        }
      })(),
    })
  }, [pathname])

  useEffect(() => {
    if (optedOut()) return
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush()
      else if (current.current) current.current.since = Date.now()
    }
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("pagehide", flush)
    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("pagehide", flush)
    }
  }, [])

  return null
}
