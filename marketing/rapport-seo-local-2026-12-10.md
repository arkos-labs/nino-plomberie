# Rapport SEO local — ninoplomberie.fr — 10 décembre 2026

**Aucun résultat n'est garanti** : nombre de clients, clics ou positions sont des objectifs à mesurer.
Rien dans ce rapport n'affirme qu'une action Google, un avis, un lien ou une position est obtenu : ce qui n'a pas été
vérifié est dit « préparé » ou « réservé au propriétaire ».

## 0. Périmètre et limites de l'inspection

- **Code inspecté** : dépôt `arkos-labs/nino-plomberie` (TanStack Start / React + Nitro, déployé sur Vercel ; pas de
  WordPress). Pages = données TypeScript (`src/data/*.ts`) + routes (`src/routes/*`).
- **Site en ligne non joignable** depuis cet environnement (le proxy de la session refuse `www.ninoplomberie.fr`,
  HTTP 403). Les contrôles ont donc porté sur le **build local** (rendu HTML réel de chaque page), pas sur la prod.
  Redirections, en-têtes réels, Core Web Vitals et indexation réelle restent **à vérifier en production**.
- Les chiffres Search Console et Google du brief ont servi de base ; je n'ai pas eu accès à Search Console ni à la fiche.

## 1. FAIT (modifié dans le dépôt, build OK, rendu HTML vérifié)

| Sujet | Modification | URLs / fichiers |
|---|---|---|
| **Nombre d'avis** | « 95 avis » → **97 avis** (note 4,3 inchangée) dans tout le site : texte visible, JSON-LD `aggregateRating`, chiffre d'accueil, `llms.txt` (138 occurrences). L'ancien chiffre contredisait la fiche Google. | `src/lib/site.ts`, `src/data/*`, `src/routes/{index,avis-clients,a-propos,services.$slug,tarifs,…}.tsx`, `public/llms.txt` |
| **/intervention/toulouse** | Title (56 car.), meta description (151 car., avec 4,3/5 sur 97 avis), suppression de la phrase vide « délais constatés par secteur : variable… » remplacée par un engagement honnête (heure d'arrivée réelle annoncée à l'appel), FAQ prix (130 / 140 € TTC publiés), lien vers `/services/debouchage-wc-toulouse` | `src/data/zone-content.ts` |
| **/services/urgence-plombier-toulouse** | Title (58 car.) et meta (153 car.) refaits ; **H1 distinct du title** (« Plombier d'urgence à Toulouse : je décroche et je me déplace, 24h/24 et 7j/7 ») ; section « Délais d'intervention constatés » (3 puces identiques, sans donnée) remplacée par « Combien de temps avant que j'arrive ? » sans délai inventé ; FAQ prix de nuit/week-end (130 € TTC « à titre indicatif », déjà publié) ; liens vers `/avis-clients` et `/services/debouchage-wc-toulouse` | `src/data/services.ts` |
| **/services/debouchage** | Title (58 car.) et meta (152 car., prix 140 € TTC publié) ; **tableau « symptôme → méthode »** ; 2 questions FAQ (prix 140 € / 250 € publiés, Toulouse comme Muret) ; « À lire aussi » + `/intervention/muret`, `/avis-clients` | `src/data/services.ts` |
| **/intervention/muret** (« plombier muret », pos. 11,4) | Meta description (154 car., adresse + 97 avis) ; renvoi vers avis clients et réalisations ; **délai non sourcé retiré** de la FAQ (« généralement dans l'heure, rarement plus de 2 heures », contraire au reste du site) ; ancre « chauffagiste à Muret » → `/services/chauffagiste-muret` | `src/data/zone-content.ts` |
| **Page orpheline corrigée** | `/services/chauffagiste-muret` (dans le sitemap, **0 lien interne**) reçoit des liens depuis `/intervention/muret` et `/services/chauffage-chaudiere` | `src/data/zone-content.ts`, `src/data/services.ts` |
| **Sitemap** | `lastmod` mis à jour (2026-12-10) pour les pages modifiées ; **le fichier statique `public/sitemap.xml` masquait la route dynamique** : les deux sont resynchronisés (109 URLs inchangées) et une note d'avertissement est ajoutée dans la route | `public/sitemap.xml`, `src/routes/sitemap[.]xml.ts` |
| **Plan avis conforme** | L'ancien gabarit proposait **10 € de réduction contre un avis 4-5★** et « ne pas laisser d'avis négatif sans nous contacter » (interdit par Google) : remplacé par un plan conforme | `marketing/avis-clients-templates.md` |

**Aucune URL supprimée, renommée ou redirigée** ; canonicals inchangés ; aucune nouvelle page ville créée.

## 2. PRÉPARÉ, non appliqué (documents prêts)

- `marketing/google-business-profile.md` — description (≈ 690 car.), catégories à vérifier, services avec noms de
  recherche et prix déjà publiés, attributs, plan photos, interdits.
- `marketing/avis-clients-templates.md` — SMS, e-mail, texte QR code (« citer le service et la ville »), réponses
  modèles positives / négatives sans fait inventé.
- `marketing/autorite-locale.md` — fiche NAP, annuaires, partenaires locaux, modèle de demande, suivi.
- Colomiers (118 imp., pos. 28,6), Blagnac (80, 33,5), Aucamville (89, 17,3), Balma (70, 71,9) : **volontairement non
  touchés** (consigne : après Toulouse). Voir §7.

## 3. RÉSERVÉ AU PROPRIÉTAIRE (Google Business Profile / comptes)

Je n'ai aucun accès au tableau de bord Google. À faire par le propriétaire de la fiche « Nino Plomberie » (ne jamais
créer de deuxième fiche) : coller la description, ajouter les catégories réelles, activer les services, cocher les
attributs vrais, ajouter des photos réelles, répondre aux avis, récupérer le lien d'avis, vérifier que Nom / Adresse /
Téléphone / Site sont identiques au site. Détails : `marketing/google-business-profile.md`.
Aussi : envoyer la demande de redirection 301 de l'ancien domaine à l'agence (`marketing/message-agence-redirection.md`).

## 4. Fichiers et écrans concernés

`src/data/{zone-content,services}.ts`, `src/lib/site.ts`, `src/routes/{index,avis-clients,a-propos,tarifs,
services.$slug,services.index,rendez-vous,zones.muretain,localites/*}.tsx` (97 avis), `src/routes/sitemap[.]xml.ts`,
`public/{sitemap.xml,llms.txt}`, `marketing/*.md`. Écrans Google : Business Profile (Infos, Services, Photos, Avis),
Search Console (Performances, Liens, Pages).

## 5. Contrôles effectués

- `npm run build` : OK. `tsc --noEmit` : **26 erreurs, identiques avant et après mes changements** (préexistantes,
  non liées : variables inutilisées, typage de routes) — non corrigées pour ne pas élargir le périmètre.
- Rendu HTML local des 4 pages : title / meta / canonical / H1 / liens `tel:` (5 à 7 par page) / JSON-LD (Service,
  FAQPage, BreadcrumbList, LocalBusiness) **parsés sans erreur** ; plus aucune occurrence « 95 avis ».
- **NAP** : une seule adresse (11 Rue François Arago, 31600 Muret) et un seul numéro (06 50 57 96 20) trouvés dans le
  pied de page, la page contact, À propos, mentions légales et le JSON-LD (`src/lib/site.ts`) ; liens `tel:` en deux
  formats équivalents (`0650579620` / `+33650579620`). Aucune divergence repérée.
- `vercel.json` : 654 redirections 301, **aucune page vivante redirigée** (hors conditions sur l'ancien domaine),
  **aucune destination cassée**, aucune boucle. Règles `/intervention/$ville`, `/services/$slug`, `/blog/$slug` :
  syntaxe littérale jamais appliquée par Vercel (inoffensives, non supprimées).
- Sitemap : 109 URLs (67 villes, 17 services, 16 blog) = brief. Canonicals présents sur toutes les pages indexables
  (pages légales volontairement en `noindex`).
- Bouton d'appel flottant « Urgence 24h/7j » présent sur toutes les pages ; images ≤ 350 Ko.
- Contenu : aucun prix, délai, certification ou chiffre nouveau ; seuls les tarifs de `/tarifs` sont repris.

## 6. Risques et arbitrages à trancher

1. **Affirmations existantes à confirmer par Nino** (laissées en l'état, non sourcées dans ce brief) : « plus de
   20 ans », « plus de 150 interventions à Toulouse sur trois ans », « 42 quartiers », cas détaillés « Saint-Cyprien /
   Minimes / Rangueil » de `/intervention/toulouse`, « mon nom figure sur mon camion », « arrivé dans l'heure »
   (avis client). S'ils ne sont pas exacts, les retirer (risque légal et de confiance).
2. **Délai Muret** : j'ai retiré « généralement dans l'heure, rarement plus de 2 heures ». Si Nino confirme ce délai
   par des interventions réelles, il peut être réintroduit.
3. **Cannibalisation possible sur « plombier muret »** : accueil et `/intervention/muret` visent la même requête.
   Vérifier dans Search Console quelle URL se classe (position 11,4) avant d'arbitrer ; ne pas créer de page.
4. **Écart d'autorité à Toulouse** : les 3 premiers ont 238 / 162 / 625 avis (4,9-5,0). Le contenu n'y suffira pas ;
   avis réels, fiche complète et liens locaux sont le levier principal.
5. **Pages peu utiles** : 85 pages ont < 100 impressions (16 sans). Ne rien supprimer sans vérifier trafic, liens
   entrants et redirection 301 (ex. `/services/plombier-pas-cher-toulouse`, très peu liée : candidate à une revue, pas
   à une suppression).
6. **Mentions légales** : `BUSINESS.insurance` et `BUSINESS.mediator` sont à `null` dans `src/lib/site.ts`
   (assurance décennale / médiateur : obligations pour un professionnel qui vend à des particuliers). À renseigner par
   Nino.
7. `public/sitemap.xml` (statique) prime sur la route dynamique : toute modification future des dates doit régénérer
   le fichier statique (note laissée dans la route).

## 7. Suite recommandée (ordre)

1. Fiche Google : appliquer `google-business-profile.md`, lancer le plan avis (réponses à tous les avis).
2. Search Console : vérifier l'URL qui se classe sur « plombier muret » ; demander l'indexation des 4 pages modifiées.
3. Après 2 à 4 semaines de mesure sur Toulouse : traiter Colomiers puis Blagnac en **enrichissant les pages
   existantes** (jamais de nouvelle page pour une variante de mot-clé).
4. Liens et citations légitimes : `marketing/autorite-locale.md` (redirection de l'ancien domaine en premier).

## 8. Plan de mesure (Search Console) — référence : 28 j avant les modifications

Point zéro (brief) : 35 clics · 4 905 impressions · CTR 0,71 % · position moyenne 26,8 ; hors marque 3 211 imp. / 6
clics ; 2 245 imp. en position ≥ 21 pour 2 clics ; marque 11 clics. Toulouse 399 imp. / 3 clics (pos. 9,9) ; urgence
469 imp. / 0 clic (pos. 53,2) ; débouchage 306 imp. / 0 clic (pos. 47,9).

| Échéance | Quoi regarder (Performances > Pages / Requêtes, période 28 j vs 28 j précédents) | Lecture |
|---|---|---|
| **2 semaines** | Pages indexées / « explorée » (Inspection d'URL) pour les 4 pages ; impressions et **CTR** de `/intervention/toulouse` (title + meta modifiés) ; requêtes « plombier toulouse », « plombier urgence toulouse », « débouchage toulouse » | Effet CTR seulement : trop tôt pour les positions |
| **6 semaines** | Par **préfixe d'URL** : `/intervention/toulouse*`, `/services/urgence*`, `/services/debouchage*`, `/intervention/muret` : clics, impressions, position moyenne ; requêtes hors marque en position ≤ 20 ; « plombier muret » ; appels depuis la fiche Google (Performances de l'établissement : appels, itinéraires, clics site) | Mouvement des pages Toulouse hors marque |
| **12 semaines** | Idem + nombre d'avis et note de la fiche (objectif de mesure, non garanti) ; liens réels (Search Console > Liens) ; appels/formulaires si un suivi existe (GTM, `ClickTracker` et `PageTracker` sont présents dans le code : vérifier dans GTM/GA quels événements `tel:` et formulaires remontent réellement) ; puis seulement décision sur Colomiers / Blagnac | Tendance et décision d'extension |

Règles de lecture : comparer à période identique ; ne pas conclure sur moins de ~100 impressions ; distinguer marque /
hors marque ; ne rien attribuer à un changement unique (avis, fiche et liens évoluent en parallèle).
