-- À exécuter une fois dans Supabase → SQL Editor, AVANT de mettre en ligne le site et l'appli.
-- Ajoute au questionnaire de herprocess.fr/decouverte.html :
--   - le téléphone et « Comment m'as-tu connue ? »
--   - un statut et une note, que Nina remplit depuis la page « Demandes » de son espace coach.
-- Sans risque : les réponses déjà reçues sont gardées (elles auront le statut « nouvelle »).

alter table public.discovery_responses
  add column if not exists phone text,
  add column if not exists source text,
  add column if not exists source_other text,
  add column if not exists status text not null default 'nouvelle',
  add column if not exists coach_note text,
  add column if not exists status_updated_at timestamptz;

-- Valeurs possibles du statut
alter table public.discovery_responses drop constraint if exists discovery_responses_status_check;
alter table public.discovery_responses
  add constraint discovery_responses_status_check
  check (status in ('nouvelle', 'rappelee', 'rdv_pris', 'pas_interessee'));

-- Lecture et mise à jour réservées à Nina, connectée à l'appli Processlab.
-- Le site continue d'écrire avec la clé serveur (service_role), qui ne passe pas par ces règles.
-- Personne d'autre ne peut lire les réponses.
drop policy if exists "coach_read_discovery_responses" on public.discovery_responses;
create policy "coach_read_discovery_responses"
  on public.discovery_responses
  for select
  using (auth.jwt() ->> 'email' = 'mallardnina16@gmail.com');

drop policy if exists "coach_update_discovery_responses" on public.discovery_responses;
create policy "coach_update_discovery_responses"
  on public.discovery_responses
  for update
  using (auth.jwt() ->> 'email' = 'mallardnina16@gmail.com')
  with check (auth.jwt() ->> 'email' = 'mallardnina16@gmail.com');

drop policy if exists "coach_delete_discovery_responses" on public.discovery_responses;
create policy "coach_delete_discovery_responses"
  on public.discovery_responses
  for delete
  using (auth.jwt() ->> 'email' = 'mallardnina16@gmail.com');
