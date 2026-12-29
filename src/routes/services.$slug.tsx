// src/routes/services.$slug.tsx — v5 (réécriture SEO complète, H2 stricts, 1re personne)
import { createFileRoute, Link, notFound } from "@tanstack/react-router"
import { getServiceBySlug, services } from "../data/services"
import { realisations } from "../data/realisations"
import {
  Phone, CheckCircle2, ChevronRight, ChevronDown,
  Droplets, Flame, Wind, Wrench, Bath, Building2, Thermometer,
  ArrowRight, ArrowUpRight, Shield, Star, Clock, Calendar, MapPin,
} from "lucide-react"
import { PageHero } from "../components/PageHero"
import { Gallery } from "../components/Gallery"
import { QuickContactForm } from "../components/QuickContactForm"
import { richText } from "../components/RichText"
import { SITE_URL, BUSINESS, BUSINESS_ID, ldScript, breadcrumbJsonLd, faqJsonLd } from "../lib/site"

const COMMUNES_PROCHES = [
  { slug: "toulouse", nom: "Toulouse" },
  { slug: "blagnac", nom: "Blagnac" },
  { slug: "balma", nom: "Balma" },
  { slug: "colomiers", nom: "Colomiers" },
  { slug: "tournefeuille", nom: "Tournefeuille" },
  { slug: "cugnaux", nom: "Cugnaux" },
  { slug: "muret", nom: "Muret" },
  { slug: "ramonville-saint-agne", nom: "Ramonville-Saint-Agne" },
  { slug: "portet-sur-garonne", nom: "Portet-sur-Garonne" },
  { slug: "plaisance-du-touch", nom: "Plaisance-du-Touch" },
  { slug: "fonsorbes", nom: "Fonsorbes" },
  { slug: "seysses", nom: "Seysses" },
  { slug: "frouzins", nom: "Frouzins" },
  { slug: "roques", nom: "Roques" },
  { slug: "pins-justaret", nom: "Pins-Justaret" },
  { slug: "labarthe-sur-leze", nom: "Labarthe-sur-Lèze" },
  { slug: "eaunes", nom: "Eaunes" },
  { slug: "villeneuve-tolosane", nom: "Villeneuve-Tolosane" },
]

export const Route = createFileRoute("/services/$slug")({
  head: ({ params }) => {
    const service = getServiceBySlug(params.slug)
    if (!service) return { meta: [{ title: "Service introuvable" }, { name: "robots", content: "noindex" }] }
    const url = `${SITE_URL}/services/${params.slug}`
    const title = service.metaTitle ?? `${service.titre} à Muret et Toulouse | Nino Plomberie`
    const description = service.metaDescription ?? service.enBref
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        ldScript({
          "@context": "https://schema.org",
          "@type": "Service",
          name: service.titre,
          serviceType: service.serviceType ?? service.titre,
          description: service.enBref,
          url,
          provider: { "@id": BUSINESS_ID },
          areaServed: [
            { "@type": "AdministrativeArea", name: "Haute-Garonne" },
            ...(service.areaServed ?? COMMUNES_PROCHES.slice(0, 8).map((c) => c.nom)).map((nom) => ({ "@type": "City", name: nom })),
          ],
          offers: { "@type": "Offer", description: service.prix, priceCurrency: "EUR" },
        }),
        ldScript(faqJsonLd(service.faq.map((f) => ({ q: f.question, a: f.reponse })))),
        ldScript(breadcrumbJsonLd([
          { name: "Accueil", path: "/" },
          { name: "Services", path: "/services" },
          { name: service.titre, path: `/services/${params.slug}` },
        ])),
      ],
    }
  },
  loader: ({ params }) => {
    const service = getServiceBySlug(params.slug)
    if (!service) throw notFound()
    return { service }
  },
  component: ServiceDetailPage,
  notFoundComponent: () => (
    <div style={{ padding: "80px 24px", textAlign: "center" }}>
      <h1 style={{ fontFamily: "var(--font-display)", color: "var(--ink-950)", marginBottom: "16px" }}>Service introuvable</h1>
      <Link to="/services" className="btn-secondary">
        ← Voir tous les services
      </Link>
    </div>
  ),
})

const iconMap: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = {
  Droplets, Flame, Wind, Wrench, Bath, Building2, Thermometer,
}

function ServiceDetailPage() {
  const { service } = Route.useLoaderData()

  const others = services.filter((s) => s.slug !== service.slug && s.listed !== false)
  const h1Parts = service.h1?.split(" : ")
  const serviceRealisations = realisations.filter((r) => r.services.includes(service.galerieSlug ?? service.slug))
  const accent = "var(--brand-400)"

  return (
    <div style={{ background: "var(--sand-50)" }}>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <PageHero
        breadcrumb={
          <nav aria-label="Fil d'Ariane">
            <ol className="page-hero-crumbs">
              <li><Link to="/">Accueil</Link></li>
              <li aria-hidden="true"><ChevronRight size={14} /></li>
              <li><Link to="/services">Services</Link></li>
              <li aria-hidden="true"><ChevronRight size={14} /></li>
              <li aria-current="page">{service.titre}</li>
            </ol>
          </nav>
        }
        kicker={service.urgence ? "Urgence 24h/24 · 7j/7" : "Muret · Toulouse · Haute-Garonne"}
        title={
          !h1Parts ? <><em>{service.titre}</em> à Muret et Toulouse</>
          : h1Parts.length > 1 ? <><em>{h1Parts[0]}</em> : {h1Parts.slice(1).join(" : ")}</>
          : service.h1
        }
        lead={service.description}
        actions={<>
          <a href={`tel:${BUSINESS.phoneIntl}`} className="btn-cta">
            <Phone size={18} />
            Appeler Nino · {BUSINESS.phone}
          </a>
          <Link to="/contact" className="btn-ghost">
            <Calendar size={18} />
            {service.ctaButtonLabel ?? "Demander un devis gratuit"}
          </Link>
        </>}
        image={service.heroImage ?? "/realisations/photo-02.jpg"}
      />

      {/* ── Contenu principal ────────────────────────────────────────────── */}
      <section style={{ padding: "64px 0 72px" }}>
        <div className="section-container" style={{ maxWidth: "1140px" }}>
          <div className="svc-layout">

            {/* ── Colonne principale ── */}
            <div style={{ minWidth: 0 }}>

              {/* En bref + prestations incluses */}
              <div className="svc-card svc-enbref">
                <div className="svc-kicker">En bref</div>
                <p style={{ margin: 0, color: "var(--ink-900)", fontSize: "1.08rem", lineHeight: 1.75 }}>{richText(service.enBref)}</p>
                {service.details.length > 0 && (
                  <ul className="svc-details" style={{ marginTop: "18px" }}>
                    {service.details.map((d) => (
                      <li key={d}>
                        <CheckCircle2 size={16} color={accent} style={{ flexShrink: 0, marginTop: "3px" }} aria-hidden="true" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Contenu SEO (si présent) */}
              {service.seoContent && service.seoContent.length > 0 && (
                <div className="svc-card">
                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    {service.seoContent.map((paragraphe, idx) => (
                      <p key={idx} style={{ color: "#475569", fontSize: "1.03rem", lineHeight: 1.8, margin: 0 }}>
                        {richText(paragraphe)}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Sections éditoriales */}
              {service.sections?.map((section) => {
                const List = section.numbered ? "ol" : "ul"
                return (
                  <div key={section.h2} className="svc-card">
                    <h2 className="svc-h2">
                      <span className="svc-bar" style={{ background: accent }} />
                      {section.h2}
                    </h2>
                    {section.text && <p className="svc-text">{richText(section.text)}</p>}
                    {section.table && section.table.length > 0 && (
                      <div style={{ overflowX: "auto", margin: "14px 0 18px", border: "1px solid #e2e8f0", borderRadius: "10px" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                          <thead>
                            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                              <th style={{ padding: "12px 16px", fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748b" }}>
                                {section.tableHeaders?.[0] ?? "Symptôme constaté"}
                              </th>
                              <th style={{ padding: "12px 16px", fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "#64748b" }}>
                                {section.tableHeaders?.[1] ?? "Action & service"}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {section.table.map((row, idx) => (
                              <tr key={idx} style={{ borderBottom: idx < section.table!.length - 1 ? "1px solid #f1f5f9" : "none" }}>
                                <td style={{ padding: "12px 16px", fontWeight: 700, color: "#1e293b", fontSize: "0.95rem" }}>
                                  {richText(row.col1)}
                                </td>
                                <td style={{ padding: "12px 16px", color: "#475569", fontSize: "0.95rem" }}>
                                  {richText(row.col2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {section.bullets && (
                      <List className={section.numbered ? "svc-list svc-list-num" : "svc-list"}>
                        {section.bullets.map((b) => <li key={b}>{richText(b)}</li>)}
                      </List>
                    )}
                    {section.photos && section.photos.length > 0 && (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "14px", margin: "16px 0" }}>
                        {section.photos.map((photo) => (
                          <figure key={photo.src + photo.legende} style={{ margin: 0, background: "#f8fafc", borderRadius: "10px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
                            <img src={photo.src} alt={photo.alt} width={600} height={450} loading="lazy" style={{ width: "100%", height: "180px", objectFit: "cover", display: "block" }} />
                            <figcaption style={{ padding: "10px 12px", fontSize: "0.84rem", color: "#475569", lineHeight: 1.5 }}>
                              {photo.legende}
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    )}
                    {section.after && <p className="svc-text" style={{ marginBottom: 0 }}>{richText(section.after)}</p>}
                  </div>
                )
              })}

              {/* Témoignage client nommé */}
              {service.temoignage && (
                <div className="svc-card" style={{ borderLeft: "4px solid var(--brand-500)", background: "#f8fafc" }}>
                  <div className="svc-kicker">Avis client vérifié sur Google</div>
                  <div style={{ display: "flex", gap: "2px", marginBottom: "8px" }} aria-hidden="true">
                    {[...Array(5)].map((_, i) => <Star key={i} size={14} fill="#eab308" color="#eab308" />)}
                  </div>
                  <p style={{ margin: "0 0 10px", color: "#1e293b", fontSize: "1.02rem", lineHeight: 1.75, fontStyle: "italic" }}>
                    « {service.temoignage.texte} »
                  </p>
                  <div style={{ fontSize: "0.88rem", fontWeight: 700, color: "#0f172a" }}>
                    {service.temoignage.nom} <span style={{ fontWeight: 500, color: "#64748b" }}>· {service.temoignage.service}</span>
                  </div>
                </div>
              )}

              {/* Photos légendées dédiées ou Galerie */}
              {service.photos && service.photos.length > 0 ? (
                <div className="svc-card">
                  <div className="svc-kicker">Photos de chantiers en Haute-Garonne</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "14px" }}>
                    {service.photos.map((photo) => (
                      <figure key={photo.src + photo.legende} style={{ margin: 0, background: "#f8fafc", borderRadius: "10px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
                        <img src={photo.src} alt={photo.alt} width={600} height={450} loading="lazy" style={{ width: "100%", height: "180px", objectFit: "cover", display: "block" }} />
                        <figcaption style={{ padding: "10px 12px", fontSize: "0.84rem", color: "#475569", lineHeight: 1.5 }}>
                          {photo.legende}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              ) : serviceRealisations.length > 0 ? (
                <div className="svc-card">
                  <div className="svc-kicker">Photos de mes chantiers</div>
                  <Gallery items={serviceRealisations} />
                </div>
              ) : null}

              {/* Bloc de preuve */}
              {service.preuve && (
                <div className="svc-card">
                  <h2 className="svc-h2">
                    <span className="svc-bar" style={{ background: accent }} />
                    {service.preuve.h2}
                  </h2>
                  {service.preuve.text && <p className="svc-text">{richText(service.preuve.text)}</p>}
                  {service.preuve.photos?.map((photo) => (
                    <figure key={photo.src} style={{ margin: "0 0 16px", maxWidth: "360px", background: "#f8fafc", borderRadius: "10px", overflow: "hidden", border: "1px solid #e2e8f0" }}>
                      <img src={photo.src} alt={photo.alt} width={600} height={450} loading="lazy" style={{ width: "100%", height: "220px", objectFit: "cover", display: "block" }} />
                      <figcaption style={{ padding: "10px 12px", fontSize: "0.84rem", color: "#475569", lineHeight: 1.5 }}>
                        {photo.legende}
                      </figcaption>
                    </figure>
                  ))}
                  {service.preuve.after && <p className="svc-text" style={{ marginBottom: 0 }}>{richText(service.preuve.after)}</p>}
                </div>
              )}

              {/* FAQ */}
              {service.faq.length > 0 && (
                <div className="svc-card">
                  <h2 className="svc-h2">
                    <span className="svc-bar" style={{ background: accent }} />
                    Questions fréquentes
                  </h2>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {service.faq.map((item) => (
                      <details key={item.question} className="svc-faq">
                        <summary>
                          <h3>{item.question}</h3>
                          <ChevronDown size={18} aria-hidden="true" className="svc-faq-chevron" />
                        </summary>
                        <p>{richText(item.reponse)}</p>
                      </details>
                    ))}
                  </div>
                </div>
              )}

              {/* Zone */}
              <div className="svc-card" style={{ marginBottom: 0 }}>
                <div className="svc-kicker">Zone d'intervention en Haute-Garonne</div>
                <p style={{ color: "#475569", fontSize: "1rem", lineHeight: 1.7, margin: "0 0 16px" }}>
                  Basé au 11 rue François Arago à Muret, j'interviens pour ce service dans toute la Haute-Garonne :
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {COMMUNES_PROCHES.map((c, i) => (
                    <Link key={c.slug} to="/intervention/$ville" params={{ ville: c.slug }} className="svc-commune">
                      <MapPin size={12} aria-hidden="true" /> {i < 6 ? `Plombier ${c.nom}` : c.nom}
                    </Link>
                  ))}
                  <Link to="/zones" className="svc-commune" style={{ fontWeight: 700, color: "var(--brand-600)" }}>
                    Voir les 60 communes couvertes →
                  </Link>
                </div>
              </div>
            </div>

            {/* ── Sidebar ── */}
            <aside className="svc-sidebar" aria-label="Contact et engagements">

              {/* Tarif */}
              <div style={{ background: "white", borderRadius: "var(--radius-sm)", padding: "28px", border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--brand-600)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "8px" }}>
                  Tarif annoncé avant travaux
                </div>
                <p style={{ color: "#334155", fontSize: "1rem", lineHeight: 1.7, margin: "0 0 20px" }}>{service.prix}</p>

                <a href={`tel:${BUSINESS.phoneIntl}`} className="btn-cta"
                  style={{ display: "flex", width: "100%", marginBottom: "10px" }}
                >
                  <Phone size={16} /> Appeler Nino · {BUSINESS.phone}
                </a>
                <Link
                  to="/contact"
                  className="btn-secondary"
                  style={{ display: "flex", width: "100%", fontSize: "0.92rem" }}
                >
                  {service.ctaButtonLabel ?? "Demander un devis gratuit"} <ArrowRight size={14} />
                </Link>
                <Link
                  to="/tarifs"
                  style={{ display: "block", textAlign: "center", marginTop: "12px", fontSize: "0.85rem", color: "var(--brand-600)", fontWeight: 600 }}
                >
                  Consulter les tarifs plombier à Muret et Toulouse
                </Link>
              </div>

              {/* Engagements */}
              <div style={{ background: "var(--brand-600)", borderRadius: "var(--radius-sm)", padding: "24px" }}>
                <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "rgba(255,255,255,0.55)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "10px" }}>
                  Mes engagements
                </div>
                {[
                  { icon: Clock,        text: "Joignable en direct 24h/24 et 7j/7" },
                  { icon: Star,         text: "Devis gratuit validé avant travaux" },
                  { icon: CheckCircle2, text: "Garantie 2 ans pièces et main-d'œuvre" },
                  { icon: Shield,       text: "Artisan à Muret depuis plus de 20 ans" },
                ].map(({ icon: I, text }) => (
                  <div key={text} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    <I size={15} color="var(--cta-400)" style={{ flexShrink: 0 }} aria-hidden="true" />
                    <span style={{ color: "rgba(255,255,255,0.88)", fontSize: "0.88rem" }}>{text}</span>
                  </div>
                ))}
              </div>

              {/* Note Google */}
              <a
                href={BUSINESS.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ background: "white", borderRadius: "var(--radius-sm)", padding: "18px 20px", display: "flex", alignItems: "center", gap: "14px", border: "1px solid #e2e8f0", textDecoration: "none" }}
              >
                <div style={{ display: "flex", gap: "2px" }} aria-hidden="true">
                  {[...Array(5)].map((_, i) => <Star key={i} size={14} fill={i < 4 ? "#eab308" : "none"} color="#eab308" />)}
                </div>
                <div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#1e293b" }}>4,2 / 5 sur Google</div>
                  <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "1px" }}>100 avis clients</div>
                </div>
              </a>
            </aside>
          </div>
        </div>
      </section>

      <QuickContactForm
        title={service.urgence ? "Une urgence ? Laissez votre numéro, je vous rappelle" : `${service.titre} : laissez votre numéro, je vous rappelle`}
        source={`service_${service.slug}`}
      />

      {/* ── Autres services ──────────────────────────────────────────────── */}
      <section style={{ background: "var(--sand-50)", padding: "56px 0 64px", borderTop: "1px solid #f1f5f9" }}>
        <div className="section-container" style={{ maxWidth: "1140px" }}>
          <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.4rem", color: "var(--ink-950)", marginBottom: "24px" }}>
            Autres interventions de plomberie et chauffage
          </div>
          <div className="feature-grid">
            {others.map((s) => {
              const RI = iconMap[s.icon] ?? Wrench
              return (
                <Link key={s.slug} to="/services/$slug" params={{ slug: s.slug }} className="feature-card">
                  <div className="feature-card-top">
                    <span className="feature-card-icon"><RI size={22} strokeWidth={1.8} /></span>
                  </div>
                  <h3>{s.titre}</h3>
                  <p>{s.sousTitre}</p>
                  <span className="feature-card-btn">Voir {s.titre.toLowerCase()} <ArrowUpRight size={14} aria-hidden="true" /></span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── À lire aussi + clôture ──────────────────────────────────────── */}
      {service.aLireAussi && service.aLireAussi.length > 0 && (
        <section style={{ background: "white", padding: "36px 0" }} aria-label="À lire aussi">
          <div className="section-container" style={{ maxWidth: "1140px" }}>
            <p style={{ margin: 0, color: "#475569", fontSize: "1rem", lineHeight: 1.8 }}>
              <strong style={{ color: "var(--ink-950)" }}>À lire aussi :</strong>{" "}
              {service.aLireAussi.map((l, i) => (
                <span key={l.to}>
                  {i > 0 && " · "}
                  {richText(`[${l.label}](${l.to})`)}
                </span>
              ))}
            </p>
          </div>
        </section>
      )}

      <section style={{ background: "linear-gradient(135deg, var(--brand-600) 0%, var(--brand-500) 60%, var(--brand-400) 100%)", padding: "64px 0" }}>
        <div className="section-container" style={{ maxWidth: "680px", textAlign: "center" }}>
          <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "clamp(1.5rem, 3vw, 2rem)", color: "white", letterSpacing: "-0.03em", marginBottom: "12px" }}>
            {service.ctaH2 ?? "Une urgence ou un devis ?"}
          </h2>
          <p style={{ color: "rgba(255,255,255,0.86)", fontSize: "1.08rem", marginBottom: "32px", lineHeight: 1.7 }}>
            {service.ctaLead ?? "J'interviens 24h/24 et 7j/7 à Muret, Toulouse et dans toute la Haute-Garonne. Devis gratuit validé avant travaux et garantie 2 ans pièces et main-d'œuvre."}
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
            <a href={`tel:${BUSINESS.phoneIntl}`} className="btn-cta">
              <Phone size={16} /> Appeler Nino · {BUSINESS.phone}
            </a>
            <Link to="/contact" className="btn-ghost">
              {service.ctaButtonLabel ?? "Demander un devis gratuit"} <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <style>{`
        .svc-text { color: #475569; font-size: 1.03rem; line-height: 1.8; margin: 0 0 14px; }
        .svc-list { color: #475569; font-size: 1.03rem; line-height: 1.75; margin: 0 0 14px; padding-left: 22px; list-style: disc; }
        .svc-list-num { list-style: decimal; }
        .svc-list li { margin-bottom: 8px; padding-left: 2px; }
        .svc-list li::marker { color: var(--brand-600); font-weight: 700; }
        .svc-list strong { color: var(--ink-950); }
        .svc-layout { display: grid; grid-template-columns: 1fr 340px; gap: 40px; align-items: start; }
        .svc-sidebar { display: flex; flex-direction: column; gap: 16px; position: sticky; top: 90px; }
        .svc-card { background: white; border-radius: var(--radius-sm); padding: 32px; margin-bottom: 20px; border: 1px solid #eef2f6; }
        .svc-enbref { border-left: 4px solid var(--cta-500); }
        .svc-kicker { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--cta-600); margin-bottom: 10px; }
        .svc-h2 { font-family: var(--font-display); font-weight: 800; font-size: 1.25rem; color: var(--ink-950); margin: 0 0 18px; display: flex; align-items: center; gap: 10px; line-height: 1.3; }
        .svc-bar { display: inline-block; width: 4px; height: 20px; border-radius: 2px; flex-shrink: 0; }
        .svc-details { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
        .svc-details li { display: flex; gap: 10px; padding: 12px 14px; background: #f8fafc; border-radius: 10px; border: 1px solid #f1f5f9; color: #334155; font-size: 0.94rem; line-height: 1.6; }
        .svc-faq { border: 1px solid #eef2f6; border-radius: var(--radius-sm); }
        .svc-faq[open] { border-color: var(--brand-200); }
        .svc-faq summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 16px 18px; min-height: 44px; }
        .svc-faq summary::-webkit-details-marker { display: none; }
        .svc-faq summary:focus-visible { outline: 2px solid var(--brand-500); outline-offset: 2px; border-radius: 12px; }
        .svc-faq h3 { margin: 0; font-size: 1rem; font-weight: 700; color: #1e293b; line-height: 1.45; }
        .svc-faq-chevron { flex-shrink: 0; color: var(--brand-500); transition: transform 0.2s ease; }
        .svc-faq[open] .svc-faq-chevron { transform: rotate(180deg); }
        .svc-faq p { margin: 0; padding: 0 18px 16px; color: #475569; font-size: 0.98rem; line-height: 1.75; }
        .svc-commune { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 999px; background: #f8fafc; border: 1px solid #e2e8f0; color: #475569; font-size: 0.84rem; text-decoration: none; transition: border-color 0.15s ease; }
        .svc-commune:hover { border-color: var(--brand-300); color: var(--brand-600); }
        @media (max-width: 960px) {
          .svc-layout { grid-template-columns: 1fr; }
          .svc-sidebar { position: static; }
        }
        @media (max-width: 560px) { .svc-card { padding: 22px; } }
        @media (prefers-reduced-motion: reduce) { .svc-faq-chevron { transition: none; } }
      `}</style>
    </div>
  )
}
