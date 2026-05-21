# ONOA Fitness • Digital Experience

> **L'Élite du Bien-être Digital.** Une expérience mobile-first conçue pour le club de fitness ultra-premium ONOA à Abidjan.

## 1. Vision du Projet
ONOA Fitness est bien plus qu'une salle de sport ; c'est un sanctuaire de performance et de luxe. Cette application web agit comme le premier point de contact digital du membre. En scannant un QR Code, l'utilisateur entame un parcours fluide de moins de 30 secondes pour rejoindre l'écosystème ONOA.

**Objectifs clés :**
- Capture intelligente de leads haute fidélité.
- Segmentation immédiate par objectifs (Musculation, Post-partum, Boss Whine, etc.).
- Récompense instantanée pour favoriser la conversion.

---

## 2. Architecture Technique (Stack Luxury Wellness)

L'application est construite sur une stack moderne, performante et scalable :
- **Framework :** React 19 (Vite)
- **Stylisme :** Tailwind CSS 4.0 (Utilisant des variables CSS pour un branding immuable)
- **Animations :** Motion (Framer Motion) pour des transitions cinématiques.
- **Composants :** Shadcn/UI (Radix UI) customisés pour le style "Sleek Interface".
- **Typographie :** Inter (Sans-serif moderne) avec un espacement de lettres élargi pour l'aspect premium.

---

## 3. Data Flow & Structure (Supabase-Ready)

Bien que fonctionnant actuellement en **Mock-Only**, le système est architecturé pour une migration transparente vers **Supabase**.

### Schéma de Données
Les interfaces définies dans `src/types.ts` suivent une structure relationnelle :
- `UserProfile` : Stocke l'identité et les métadonnées de segmentation.
- `FitnessGoal` : Enum des objectifs pour faciliter l'analyse marketing.

### Flux de Navigation
1. **WelcomeScreen (`onStart`)** : Initialisation de l'expérience.
2. **OnboardingForm (`formData`)** : Collecte segmentée en 4 étapes (Identité -> Détails -> Objectifs -> Confirmation).
3. **Dashboard (`user`)** : Injection des données collectées pour une personnalisation en temps réel (Greeting, Goal highlighting).

---

## 4. Expérience Utilisateur (UX/UI)

### Direction Artistique
S'inspirant d'**Equinox** et **Alo Yoga**, le design mise sur le minimalisme chic :
- **Deep Black (`#000000`)** : Profondeur et exclusivité.
- **Gold (`#C7A27C`)** : Prestige et réussite.
- **Cream (`#F4E7D3`)** : Confort et élégance.

### Mobile-First
L'interface est conçue exclusivement pour une utilisation à une main (Reachability). Les boutons sont larges, tactiles (min. 48px) et les retours haptiques visuels sont omniprésents via Motion.

---

## 5. Dashboard Admin & Segmentation (Perspectives)

Dans une version connectée à un backend, le client ONOA peut visualiser via la structure actuelle :
- **Liste des Leads :** Exportation facile des numéros WhatsApp pour relance immédiate par la conciergerie.
- **Heatmap des Objectifs :** Segmentation automatique du club. Savoir en temps réel si 60% de vos membres sont intéressés par le "Boss Whine" versus la "Musculation" pour adapter le planning.
- **Engagement :** Suivi de l'utilisation des codes promotions générés dynamiquement.

---

## 6. Installation & Développement

### Pré-requis
- Node.js 18+

### Commandes
```bash
# Installation des dépendances
npm install

# Lancement du serveur de développement
npm run dev

# Construction pour la production
npm run build
```

---

## 7. Évolutivité du Système
L'architecture actuelle utilise le pattern des **Services simulés**. Pour passer à la production :
1. Installer `@supabase/supabase-js`.
2. Remplacer les appels `localStorage` dans `App.tsx` par des requêtes `onboarding_profiles`.
3. L'UI ne subira aucune modification car elle consomme déjà des objets typés robustes.

---
*ONOA Fitness - L'Athlétisme Élégant.*
