// src/routes/politique-confidentialite.tsx
import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/politique-confidentialite")({
  head: () => ({
    meta: [
      { title: "Politique de Confidentialité — Nino Plomberie 31" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PolitiqueConfidentialitePage,
})

function PolitiqueConfidentialitePage() {
  return (
    <div style={{ background: "#f9fafb", padding: "64px 0" }}>
      <div className="section-container" style={{ maxWidth: "800px" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontWeight: 900, color: "var(--ink-950)", fontSize: "2.2rem", marginBottom: "8px" }}>
          Politique de Confidentialité
        </h1>
        <p style={{ color: "#9ca3af", fontSize: "0.875rem", marginBottom: "40px" }}>
          Conformément au RGPD (Règlement Général sur la Protection des Données — UE 2016/679)
        </p>

        {[
          {
            titre: "1. Responsable du traitement",
            contenu: [
              "Nino Plomberie 31 — Entreprise individuelle",
              "SIREN : 532 365 988",
              "SIRET (Siège) : 532 365 988 00023",
              "Adresse : 11 Rue François Arago, 31600 Muret",
              "Responsable : Christophe Hajjar",
              "Contact DPO : contact.ninoplomberie@gmail.com",
            ],
          },
          {
            titre: "2. Données collectées",
            contenu: [
              "Formulaire de contact : nom, prénom, email, téléphone, adresse, message.",
              "Navigation : cookies techniques (aucun cookie publicitaire tiers utilisé).",
            ],
          },
          {
            titre: "3. Finalités du traitement",
            contenu: [
              "Répondre à vos demandes de devis et d'intervention.",
              "Améliorer la qualité de nos services.",
              "Respecter nos obligations légales (conservation des factures 10 ans).",
            ],
          },
          {
            titre: "4. Base légale",
            contenu: [
              "Exécution d'un contrat ou de mesures précontractuelles (formulaire de devis).",
              "Intérêt légitime (amélioration du service).",
              "Consentement (cookies optionnels le cas échéant).",
            ],
          },
          {
            titre: "5. Durée de conservation",
            contenu: [
              "Données de contact : 3 ans après le dernier contact.",
              "Données de facturation : 10 ans (obligation légale).",
            ],
          },
          {
            titre: "6. Destinataires des données",
            contenu: [
              "Vos données ne sont jamais vendues ni cédées à des tiers à des fins commerciales.",
              "Sous-traitants techniques : Vercel (hébergement), Resend (envoi emails).",
              "Tous nos sous-traitants sont soumis à des garanties contractuelles RGPD.",
            ],
          },
          {
            titre: "7. Vos droits",
            contenu: [
              "Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation et de portabilité de vos données.",
              "Vous pouvez exercer ces droits par email à : contact.ninoplomberie@gmail.com",
              "En cas de réclamation : autorité compétente — CNIL (www.cnil.fr).",
            ],
          },
          {
            titre: "8. Cookies",
            contenu: [
              "Cookies techniques nécessaires au fonctionnement du site (session, sécurité) : déposés sans consentement, car indispensables.",
              "Mesure d'audience Google Analytics (Google Ireland Ltd) et Microsoft Clarity (Microsoft Corporation) : analyse de la navigation (pages vues, clics, défilement, enregistrements de sessions avec masquage des champs saisis) afin d'améliorer le site. Ces cookies ne sont déposés qu'après votre accord via le bandeau, pour une durée maximale de 13 mois. Votre choix est conservé 6 mois.",
              "Aucun cookie publicitaire n'est utilisé.",
              "Vous pouvez modifier votre choix à tout moment grâce au lien « Gérer les cookies » en bas de chaque page.",
            ],
          },
        ].map(({ titre, contenu }) => (
          <section key={titre} style={{ marginBottom: "32px" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, color: "var(--ink-950)", fontSize: "1.15rem", marginBottom: "12px" }}>
              {titre}
            </h2>
            {contenu.map((line, i) => (
              <p key={i} style={{ color: "#374151", lineHeight: 1.7, marginBottom: "6px", fontSize: "1.05rem" }}>
                • {line}
              </p>
            ))}
          </section>
        ))}

        <p style={{ color: "#9ca3af", fontSize: "0.8rem", marginTop: "32px" }}>
          Dernière mise à jour : {new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>
    </div>
  )
}
