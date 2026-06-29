# Architecture Onoa (Phase 1) & Checklist de Déploiement

Ce document centralise notre stratégie d'architecture hybride 100% robuste, pensée pour un coût nul ou minime en Phase 1, tout en étant prête pour une scalabilité massive.

## Pivot Stratégique (En cours)
Nous avons décidé d'abandonner temporairement l'intégration de WhatsApp Cloud API (qui nécessite de lourdes vérifications administratives côté Meta) pour l'authentification. 
L'inscription et la vérification des utilisateurs s'appuient désormais exclusivement sur l'**Authentification Native Supabase par Email et Mot de passe (ainsi que Google OAuth)**. Le numéro WhatsApp reste demandé dans le formulaire à des fins de CRM, mais ne bloque plus la création du compte.

## 1. La Stack Architecturale (Zéro Faille)

- **Backend & Automatisation Interne : Supabase**
  - **Base de données & Auth :** PostgreSQL sécurisé avec RLS.
  - **Authentification :** Supabase Auth (Email/Password + Google OAuth). Les utilisateurs reçoivent un lien de confirmation par email natif de Supabase.
  - **Logique Métier (Webhooks internes) :** Utilisation des *Supabase Edge Functions* (Deno) et des déclencheurs *Database Webhooks* natifs pour les tâches asynchrones.
- **Stockage & CDN : Cloudflare R2**
  - Afin de ne pas saturer le stockage gratuit de Supabase, tous les médias (Images des QR Codes, avatars, reçus) seront stockés sur **Cloudflare R2**. 
  - *Pourquoi R2 ?* Coût de sortie (Egress) = 0$. Parfaitement compatible avec l'API S3.

---

## 2. Checklist des Étapes Restantes

### ✅ Phase A : Infrastructure (Terminée)
- [x] Nettoyage des anciennes dépendances (Render, Evolution API).
- [x] Pivot vers Supabase Edge Functions au lieu de Pipedream/Make.
- [x] Création et configuration du bucket **Cloudflare R2** (Clés d'API S3 injectées dans le `.env.local`).

### ⚙️ Phase B : Automatisation Interne & Auth (Supabase)
- [x] **Activation Supabase Auth** : Inscription par email activée et intégrée dans le Frontend.
- [x] **Suppression des configurations Meta** : Edge Functions et variables d'environnement liées à WhatsApp retirées.
- [ ] **Développement de l'Edge Function d'Envoi d'Email Transac** (Optionnel, si on veut remplacer l'emailing natif par Resend).
- [ ] **Configuration du Database Webhook `pass_activation`** : Déclencheur SQL direct dans Postgres pour gérer l'activation d'un pass après paiement.

---

## 3. Quand passer à une automatisation externe (Phase 2+) ?

Aujourd'hui, notre architecture Supabase + Cloudflare R2 permet d'évoluer de manière robuste et sans coût additionnel pour la Phase 1. 

**Nous aurons besoin d'utiliser des outils externes (Pipedream, Make payant) UNIQUEMENT lorsque :**
1. **Intégrations Tiers Complexes :** Si nous devons synchroniser des données avec des logiciels qui n'ont pas d'API REST simple.
2. **Logique Conditionnelle Visuelle :** Si l'équipe marketing/commerciale a besoin de modifier les workflows de manière visuelle (glisser-déposer).
3. **Orchestration à Longue Durée :** Si un workflow doit "attendre 3 jours" puis vérifier une action avant de relancer le client.
