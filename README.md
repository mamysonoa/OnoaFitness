# ONOA Fitness • Digital Experience

> **L'Élite du Bien-être Digital.** Une expérience mobile-first conçue pour le club de fitness ultra-premium ONOA à Abidjan.

## 1. Vision du Projet
ONOA Fitness est bien plus qu'une salle de sport ; c'est un sanctuaire de performance et de luxe. Cette application web agit comme le premier point de contact digital du membre. En scannant un QR Code, l'utilisateur entame un parcours fluide de moins de 30 secondes pour rejoindre l'écosystème ONOA.

**Objectifs clés :**
- Capture intelligente de leads haute fidélité.
- Segmentation immédiate par objectifs (Musculation, Post-partum, Boss Whine, etc.).
- Récompense instantanée pour favoriser la conversion.

---

## 2. Architecture Technique (Stack Luxury Wellness - MVP Lean)

L'application est construite sur une stack moderne, ultra-robuste et scalable sans dépendance d'automatisation externe pour le MVP :
- **Frontend :** React 19 (Vite) avec TypeScript.
- **Backend & DB :** Supabase (PostgreSQL, Auth, Edge Functions).
- **Stylisme :** Tailwind CSS 4.0 (Variables CSS pour un branding immuable).
- **Animations :** Motion (Framer Motion) pour des transitions cinématiques.
- **Stockage Médias :** Cloudflare R2 (Performance extrême, 0$ egress).

---

## 3. Data Flow & Structure (Supabase Ready)

Le système est architecturé autour de la puissance de **Supabase**.

### Flux d'Authentification & Données
1. **WelcomeScreen** : Initialisation de l'expérience.
2. **OnboardingForm** : Collecte segmentée. L'utilisateur renseigne son numéro (CRM) puis crée son compte via **Supabase Auth (Email/Password ou Google OAuth)**. Une vérification d'email native sécurise l'accès.
3. **Dashboard** : Une fois authentifié, l'utilisateur accède à son espace membre personnalisé, alimenté en temps réel par les données de PostgreSQL.

---

## 4. Expérience Utilisateur (UX/UI)

### Direction Artistique
S'inspirant d'**Equinox** et **Alo Yoga**, le design mise sur le minimalisme chic :
- **Deep Black (`#000000`)** : Profondeur et exclusivité.
- **Gold (`#C7A27C`)** : Prestige et réussite.
- **Cream (`#F4E7D3`)** : Confort et élégance.

### Mobile-First & IMAX Bounding
L'interface est conçue exclusivement pour s'adapter à tous les appareils de façon impeccable :
- **Reachability Mobile** : Boutons tactiles larges, contrôles à une main.
- **IMAX 27" & Tablet Compatibility** : Tous les modals du site (Visite 360°, Planning, Détails) appliquent des règles de proportions maximum (`max-w-[1200px]`) pour éviter l'étirement excessif de l'interface.

---

## 5. Dashboard Admin & Configuration

Un panneau d'administration sécurisé (`AdminPanel.tsx`) permet d'administrer et configurer dynamiquement le site en temps réel :
- **Gestion des Visites Virtuelles** : Liens distincts configurables.
- **Gestion des Vidéos & Médias** : Éditeur JSON en direct.
- **Visuels & Planning** : Personnalisation fluide des titres d'onglets, images, logos, etc.

---

## 6. Installation & Développement

### Pré-requis
- Node.js 18+
- Un projet Supabase configuré
- Renseigner les variables dans `.env.local`

### Commandes
```bash
# Installation des dépendances
npm install

# Lancement du serveur de développement local
npm run dev

# Construction pour la production
npm run build
```

---
*ONOA Fitness - L'Athlétisme Élégant.*
