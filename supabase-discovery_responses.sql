-- À exécuter une fois dans Supabase → SQL Editor.
-- Crée la table où sont enregistrées les réponses du questionnaire de herprocess.fr/decouverte.html.
-- Pour consulter les réponses : Supabase → Table Editor → discovery_responses.

create table if not exists public.discovery_responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  first_name text not null,
  priorities text[] not null default '{}',
  priorities_other text,
  tried text[] not null default '{}',
  tried_other text,
  tried_details text,
  needs text[] not null default '{}',
  start_when text,
  message text
);

-- Sécurité : RLS activé sans aucune règle publique.
-- Seul le serveur du site (clé service_role) peut écrire, et toi depuis le tableau de bord Supabase.
alter table public.discovery_responses enable row level security;
