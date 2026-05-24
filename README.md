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

### Mobile-First & IMAX Bounding (Anti-Stretch Architecture)
L'interface est conçue exclusivement pour s'adapter à tous les appareils de façon impeccable :
- **Reachability Mobile** : Boutons tactiles larges, contrôles à une main, et retours visuels tactiles haptiques.
- **IMAX 27" & Tablet Compatibility** : Tous les modals du site (Visite 360°, Planning, Détails des Coachs, et Vidéos & Médias) appliquent des règles de proportions maximum (`max-w-[1200px]` à `max-w-[1450px]` sur grands écrans) pour éviter l'étirement excessif de l'interface et préserver un style premium.
- **Système de Lightbox Enrichi** : Une visionneuse premium lit à la fois les clichés haute définition et les flux vidéo dynamiques tout en préservant des bordures de 4% assorties aux grilles média.

---

## 5. Dashboard Admin & Segmentation Élite

Un panneau d'administration sécurisé en local (`AdminPanel.tsx`) permet d'administrer et configurer dynamiquement le site en temps réel :
- **Gestion des Visites Virtuelles** : Liens distincts configurables pour la Salle Fitness et l'univers SPA de façon découplée.
- **Gestion des Vidéos & Médias** : Éditeur JSON en direct facilitant l'intégration, la modification de formats (16:9, 1:1, 9:16), de types (photos/vidéos looping), de durées, et de résolutions sans toucher à une seule ligne de code.
- **Visuels & Planning** : Personnalisation fluide des titres d'onglets, images de plannings, logos, liens géographiques de navigation et métadonnées.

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
