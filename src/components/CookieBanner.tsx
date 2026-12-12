// src/components/CookieBanner.tsx — bandeau de consentement (CNIL) pour la mesure d'audience :
// Microsoft Clarity (cartes de chaleur, enregistrements de sessions) et Google Analytics 4.
// Les deux déposent des cookies : ils ne sont chargés qu'après un clic sur « Tout accepter ». Refuser doit être aussi simple qu'accepter (règle CNIL).
// Le choix est gardé 6 mois sur l'appareil, puis redemandé. Le lien « Gérer les cookies »
// du pied de page rouvre le bandeau (événement "nino:cookies").
import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { track } from '../lib/track'

// ID public du projet Clarity (visible dans le code de toute page qui le charge)
const CLARITY_ID =
  (import.meta.env.VITE_CLARITY_ID as string | undefined) || 'zruyusffy6'
// Balise Google (conteneur GTM-PN72PD5D) qui porte Google Analytics 4 (G-HHPJPXZ4R1)
const GOOGLE_TAG_ID =
  (import.meta.env.VITE_GOOGLE_TAG_ID as string | undefined) || 'GTM-PN72PD5D'
const STORAGE_KEY = 'nino-consent'
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 182 // ~6 mois (durée max recommandée par la CNIL)

type Choice = 'granted' | 'denied'

declare global {
  interface Window {
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] }
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

function readChoice(): Choice | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const { choice, at } = JSON.parse(raw) as { choice?: string; at: number }
    if (Date.now() - at > MAX_AGE_MS) return null
    return choice === 'granted' || choice === 'denied' ? choice : null
  } catch {
    return null
  }
}

function saveChoice(choice: Choice) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ choice, at: Date.now() }),
    )
  } catch {
    /* stockage indisponible : le bandeau sera simplement redemandé */
  }
}

function loadClarity() {
  if (!CLARITY_ID || typeof window === 'undefined') return
  if (window.clarity) {
    window.clarity('consentv2', {
      ad_Storage: 'denied',
      analytics_Storage: 'granted',
    })
    return
  }
  // Code officiel Clarity
  ;(function (c: any, l: Document, a: string, r: string, i: string) {
    c[a] =
      c[a] ||
      function (...args: unknown[]) {
        ;(c[a].q = c[a].q || []).push(args)
      }
    const t = l.createElement(r) as HTMLScriptElement
    t.async = true
    t.src = 'https://www.clarity.ms/tag/' + i
    const y = l.getElementsByTagName(r)[0]
    y.parentNode!.insertBefore(t, y)
  })(window, document, 'clarity', 'script', CLARITY_ID)
  ;(window as Window).clarity?.('consentv2', {
    ad_Storage: 'denied',
    analytics_Storage: 'granted',
  })
}

function revokeClarity() {
  // Demande à Clarity d'effacer ses cookies et d'arrêter la collecte pour cette visite
  window.clarity?.('consentv2', {
    ad_Storage: 'denied',
    analytics_Storage: 'denied',
  })
  window.clarity?.('consent', false)
}

// Mode consentement Google : mesure d'audience oui, publicité et données personnelles non
const GOOGLE_GRANTED = {
  analytics_storage: 'granted',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}

function loadGoogleTag() {
  if (!GOOGLE_TAG_ID || typeof window === 'undefined') return
  window.dataLayer = window.dataLayer || []
  if (!window.gtag) {
    // gtag doit pousser l'objet « arguments » tel quel (exigence de la balise Google)
    window.gtag = function () {
      window.dataLayer!.push(arguments)
    }
  }
  if (document.querySelector('script[data-google-tag]')) {
    window.gtag('consent', 'update', GOOGLE_GRANTED)
    return
  }
  window.gtag('consent', 'default', GOOGLE_GRANTED)
  window.gtag('js', new Date())
  const s = document.createElement('script')
  s.async = true
  s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GOOGLE_TAG_ID
  s.dataset.googleTag = '1'
  document.head.appendChild(s)
}

function revokeGoogleTag() {
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' })
  // Efface les cookies Google Analytics déjà déposés (_ga, _ga_XXXX)
  const host = window.location.hostname.replace(/^www\./, '')
  for (const c of document.cookie.split('; ')) {
    const name = c.split('=')[0]
    if (!name || !name.startsWith('_ga')) continue
    for (const domain of ['', '; domain=' + host, '; domain=.' + host])
      document.cookie =
        name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + domain
  }
}

function loadAnalytics() {
  loadClarity()
  loadGoogleTag()
}

function revokeAnalytics() {
  revokeClarity()
  revokeGoogleTag()
}

export function CookieBanner() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!CLARITY_ID) return // rien à demander tant que Clarity n'est pas configuré
    const choice = readChoice()
    if (choice === 'granted') loadAnalytics()
    else if (choice === null) setOpen(true)

    const reopen = () => setOpen(true)
    window.addEventListener('nino:cookies', reopen)
    return () => window.removeEventListener('nino:cookies', reopen)
  }, [])

  if (!open) return null

  const decide = (choice: Choice) => {
    saveChoice(choice)
    // Compté dans le tableau de bord Telegram (sauf pour Nino : ?notrack)
    let me = false
    try {
      me = localStorage.getItem('nino-notrack') === '1'
    } catch {
      /* stockage indisponible */
    }
    if (!me)
      track({
        event: choice === 'granted' ? 'cookies_accept' : 'cookies_refuse',
      })
    if (choice === 'granted') loadAnalytics()
    else revokeAnalytics()
    setOpen(false)
  }

  return (
    <div
      className="cookie-overlay"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000, // au-dessus du bouton flottant « Urgence 24h/7j »
        background: 'rgba(15,23,42,0.55)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-title"
        className="cookie-banner"
        style={{
          width: '100%',
          maxWidth: '560px',
          margin: 'auto', // centré, et défilable si l'écran est trop petit
          background: 'var(--white)',
          borderRadius: '28px',
          boxShadow: '0 24px 60px rgba(15,23,42,0.35)',
          padding: '30px 36px 24px',
          textAlign: 'center',
          color: 'var(--ink-800)',
        }}
      >
        <h2
          id="cookie-title"
          style={{
            margin: '0 0 14px',
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: '1.75rem',
            lineHeight: 1.15,
            color: 'var(--ink-950)',
          }}
        >
          Ce site utilise des cookies
        </h2>
        <p
          style={{
            margin: '0 auto 22px',
            maxWidth: '440px',
            fontSize: '0.98rem',
            lineHeight: 1.55,
            color: 'var(--ink-700)',
          }}
        >
          Les cookies servent à faire fonctionner le site et à comprendre
          comment il est utilisé. Vous choisissez ceux que vous autorisez.
        </p>

        <div
          style={{
            display: 'grid',
            gap: '10px',
            textAlign: 'left',
            marginBottom: '16px',
          }}
        >
          <Card titre="Cookies nécessaires">
            Sécurité du site et mémorisation de votre choix sur les cookies. Ils
            sont indispensables : pas besoin de votre accord.
          </Card>
          <Card titre="Mesure d'audience">
            Pages les plus visitées, clics, défilement, parcours sur le site
            (Google Analytics, Microsoft Clarity). Ils servent à améliorer le
            site et ne sont déposés qu'avec votre accord.
          </Card>
        </div>

        <p
          style={{
            margin: '0 auto 22px',
            maxWidth: '400px',
            fontSize: '0.85rem',
            lineHeight: 1.5,
            color: 'var(--ink-600)',
          }}
        >
          Votre choix n'a aucune conséquence sur l'accès au site. Vous pouvez le
          modifier à tout moment via « Gérer les cookies » en bas de page.
        </p>

        {/* Refuser doit être aussi simple et visible qu'accepter (recommandation CNIL) */}
        <div style={{ display: 'grid', gap: '10px' }}>
          <button
            type="button"
            onClick={() => decide('granted')}
            style={btn(true)}
          >
            Tout accepter
          </button>
          <button
            type="button"
            onClick={() => decide('denied')}
            style={btn(false)}
          >
            Tout refuser
          </button>
        </div>
        <Link
          to="/politique-confidentialite"
          onClick={() => setOpen(false)}
          style={{
            display: 'inline-block',
            marginTop: '16px',
            fontSize: '0.95rem',
            color: 'var(--ink-700)',
            textDecoration: 'underline',
          }}
        >
          En savoir plus
        </Link>
      </div>
      <style>{`
        @media (max-width: 560px) {
          .cookie-banner { padding: 28px 20px 22px !important; border-radius: 22px !important; }
          .cookie-banner h2 { font-size: 1.55rem !important; }
        }
      `}</style>
    </div>
  )
}

function Card({
  titre,
  children,
}: {
  titre: string
  children: React.ReactNode
}) {
  return (
    <div
      style={{
        background: 'var(--sand-100)',
        borderRadius: '16px',
        padding: '13px 18px',
      }}
    >
      <p
        style={{
          margin: '0 0 4px',
          fontWeight: 700,
          fontSize: '0.95rem',
          color: 'var(--ink-950)',
        }}
      >
        {titre}
      </p>
      <p
        style={{
          margin: 0,
          fontSize: '0.9rem',
          lineHeight: 1.5,
          color: 'var(--ink-700)',
        }}
      >
        {children}
      </p>
    </div>
  )
}

function btn(primary: boolean): React.CSSProperties {
  return {
    width: '100%',
    padding: '13px 22px',
    borderRadius: '999px',
    fontWeight: 700,
    fontSize: '1.05rem',
    cursor: 'pointer',
    border: '2px solid var(--brand-500)',
    background: primary ? 'var(--brand-500)' : 'var(--white)',
    color: primary ? 'var(--white)' : 'var(--brand-500)',
  }
}

/** À appeler depuis un lien « Gérer les cookies » pour rouvrir le bandeau. */
export function openCookieSettings() {
  window.dispatchEvent(new Event('nino:cookies'))
}
