-- Atena — portal ABA para famílias.
-- Rodar inteiro no SQL Editor do Supabase. Idempotente: pode rodar de novo.
--
-- Modelo de acesso (a RLS é a barreira real; as telas só repetem a checagem):
--   * terapeuta: vê e edita só as crianças que ele mesmo cadastrou.
--   * família:   só LÊ as crianças a que foi vinculada por convite, e só
--                escreve duas coisas — mensagens e "tarefa feita" (esta via
--                função, pra não poder alterar o resto da tarefa).

-- ---------------------------------------------------------------- tabelas

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  papel text not null check (papel in ('terapeuta', 'familia')),
  criado_em timestamptz not null default now()
);

create table if not exists public.criancas (
  id uuid primary key default gen_random_uuid(),
  terapeuta_id uuid not null references public.profiles (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  data_nascimento date,
  criado_em timestamptz not null default now()
);

create table if not exists public.familia_crianca (
  crianca_id uuid not null references public.criancas (id) on delete cascade,
  familia_id uuid not null references public.profiles (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (crianca_id, familia_id)
);

create table if not exists public.convites (
  token uuid primary key default gen_random_uuid(),
  crianca_id uuid not null references public.criancas (id) on delete cascade,
  criado_por uuid not null references public.profiles (id) on delete cascade,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '14 days',
  usado_em timestamptz,
  usado_por uuid references public.profiles (id) on delete set null
);

-- Objetivo de ensino. "descricao_familia" é o texto que a família vê, sem
-- jargão técnico (o terapeuta escreve pensando nos pais).
create table if not exists public.programas (
  id uuid primary key default gen_random_uuid(),
  crianca_id uuid not null references public.criancas (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 120),
  descricao_familia text not null default '' check (char_length(descricao_familia) <= 1000),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table if not exists public.sessoes (
  id uuid primary key default gen_random_uuid(),
  crianca_id uuid not null references public.criancas (id) on delete cascade,
  terapeuta_id uuid not null references public.profiles (id) on delete cascade,
  data date not null default current_date,
  resumo_familia text not null default '' check (char_length(resumo_familia) <= 2000),
  criado_em timestamptz not null default now()
);

create table if not exists public.registros (
  id uuid primary key default gen_random_uuid(),
  sessao_id uuid not null references public.sessoes (id) on delete cascade,
  programa_id uuid not null references public.programas (id) on delete cascade,
  acertos int not null check (acertos >= 0),
  tentativas int not null check (tentativas > 0 and tentativas <= 200),
  nivel_ajuda text not null check (nivel_ajuda in ('independente', 'verbal', 'gestual', 'modelo', 'fisica_parcial', 'fisica_total')),
  check (acertos <= tentativas),
  unique (sessao_id, programa_id)
);

create table if not exists public.tarefas (
  id uuid primary key default gen_random_uuid(),
  crianca_id uuid not null references public.criancas (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 160),
  instrucoes text not null default '' check (char_length(instrucoes) <= 2000),
  criado_em timestamptz not null default now(),
  concluida_em timestamptz,
  concluida_por uuid references public.profiles (id) on delete set null
);

create table if not exists public.mensagens (
  id uuid primary key default gen_random_uuid(),
  crianca_id uuid not null references public.criancas (id) on delete cascade,
  autor_id uuid not null references public.profiles (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 2000),
  criado_em timestamptz not null default now()
);

create index if not exists criancas_terapeuta_idx on public.criancas (terapeuta_id);
create index if not exists familia_crianca_familia_idx on public.familia_crianca (familia_id);
create index if not exists programas_crianca_idx on public.programas (crianca_id);
create index if not exists sessoes_crianca_idx on public.sessoes (crianca_id, data);
create index if not exists registros_programa_idx on public.registros (programa_id);
create index if not exists tarefas_crianca_idx on public.tarefas (crianca_id);
create index if not exists mensagens_crianca_idx on public.mensagens (crianca_id, criado_em);

-- Código de acesso para criar conta de terapeuta. Fica só como hash (sha256 do
-- código em minúsculas) e a tabela não tem nenhuma policy: ninguém lê pelo
-- app. Sem código cadastrado, ninguém consegue criar conta de terapeuta.
create table if not exists public.config (
  chave text primary key,
  valor text not null
);
alter table public.config enable row level security;
revoke all on public.config from anon, authenticated;

-- ---------------------------------------------------------------- perfil automático

-- Confere o código de acesso de terapeuta. O app usa para dar uma mensagem
-- clara; a barreira de verdade é o gatilho abaixo, porque a chave pública do
-- Supabase permite chamar o cadastro direto, sem passar pelas telas do site.
create or replace function public.codigo_terapeuta_ok(c text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.config
    where chave = 'hash_codigo_terapeuta'
      and valor = encode(sha256(convert_to(lower(trim(coalesce(c, ''))), 'UTF8')), 'hex')
  );
$$;

-- Toda conta nova ganha perfil. O papel vem do cadastro: só 'terapeuta' ou
-- 'familia' — qualquer outro valor vira 'familia', que sem convite não
-- enxerga nada. Criar conta de terapeuta exige o código de acesso; sem ele o
-- cadastro inteiro é recusado.
create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  novo_papel text := case when new.raw_user_meta_data ->> 'papel' = 'terapeuta' then 'terapeuta' else 'familia' end;
begin
  if novo_papel = 'terapeuta' and not public.codigo_terapeuta_ok(new.raw_user_meta_data ->> 'codigo') then
    raise exception 'Código de acesso de terapeuta inválido.';
  end if;

  insert into public.profiles (id, nome, papel)
  values (
    new.id,
    coalesce(left(new.raw_user_meta_data ->> 'nome', 120), ''),
    novo_papel
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ---------------------------------------------------------------- funções de acesso

-- security definer: as policies consultam criancas/familia_crianca, que têm
-- RLS própria; chamar direto causaria recursão de policy.
create or replace function public.e_terapeuta_da(c uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.criancas where id = c and terapeuta_id = auth.uid());
$$;

create or replace function public.e_familia_da(c uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.familia_crianca where crianca_id = c and familia_id = auth.uid());
$$;

create or replace function public.e_terapeuta()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and papel = 'terapeuta');
$$;

create or replace function public.tem_acesso(c uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.e_terapeuta_da(c) or public.e_familia_da(c);
$$;

-- ---------------------------------------------------------------- evoluções (colunas novas)
-- Cada uma com "if not exists": rodar o arquivo de novo num banco já criado
-- só acrescenta o que falta.

-- Orientação para a família treinar em casa, por objetivo (texto + vídeo opcional).
alter table public.programas
  add column if not exists orientacao_casa text not null default '' check (char_length(orientacao_casa) <= 2000);
alter table public.programas
  add column if not exists video_url text check (video_url is null or (char_length(video_url) <= 500 and video_url ~* '^https?://'));

-- O que a família conta ao marcar a tarefa como feita.
alter table public.tarefas
  add column if not exists vezes integer check (vezes is null or vezes between 1 and 200);
alter table public.tarefas
  add column if not exists como_foi text check (como_foi is null or como_foi in ('facil', 'com_ajuda', 'dificil'));
alter table public.tarefas
  add column if not exists obs_familia text not null default '' check (char_length(obs_familia) <= 1000);

-- Próxima sessão (definida pelo terapeuta) e arquivamento (reversível) da criança.
alter table public.criancas add column if not exists proxima_sessao timestamptz;
alter table public.criancas add column if not exists arquivada boolean not null default false;

-- Registro de comportamento: o terapeuta define o que medir em cada criança
-- (frequência = quantas vezes; duração = quanto tempo) e anota cada episódio.
-- A família só vê o resumo por dia dos comportamentos que o terapeuta liberar;
-- as anotações ABC (antecedente/consequência) nunca saem do terapeuta.
create table if not exists public.comportamentos (
  id uuid primary key default gen_random_uuid(),
  crianca_id uuid not null references public.criancas (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  tipo text not null check (tipo in ('frequencia', 'duracao')),
  descricao text not null default '' check (char_length(descricao) <= 500),
  visivel_familia boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table if not exists public.ocorrencias (
  id uuid primary key default gen_random_uuid(),
  comportamento_id uuid not null references public.comportamentos (id) on delete cascade,
  data date not null,
  segundos integer check (segundos is null or segundos between 1 and 86400),
  antecedente text not null default '' check (char_length(antecedente) <= 500),
  consequencia text not null default '' check (char_length(consequencia) <= 500),
  observacao text not null default '' check (char_length(observacao) <= 500),
  criado_em timestamptz not null default now()
);
create index if not exists ocorrencias_comportamento_data on public.ocorrencias (comportamento_id, data);
create index if not exists comportamentos_crianca on public.comportamentos (crianca_id);

-- ---------------------------------------------------------------- RLS

alter table public.profiles enable row level security;
alter table public.criancas enable row level security;
alter table public.familia_crianca enable row level security;
alter table public.convites enable row level security;
alter table public.programas enable row level security;
alter table public.sessoes enable row level security;
alter table public.registros enable row level security;
alter table public.tarefas enable row level security;
alter table public.mensagens enable row level security;
alter table public.comportamentos enable row level security;
alter table public.ocorrencias enable row level security;

-- profiles: cada um vê o próprio; quem divide uma criança vê o nome do outro
-- (pra mostrar o autor das mensagens). Papel não muda pelo app.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select using (
  id = auth.uid()
  or exists (
    select 1 from public.criancas c
    left join public.familia_crianca fc on fc.crianca_id = c.id
    where (c.terapeuta_id = profiles.id or fc.familia_id = profiles.id)
      and public.tem_acesso(c.id)
  )
);
-- Sem policy de update: o papel nunca muda pelo app, e o nome vem do cadastro.
drop policy if exists profiles_update on public.profiles;

-- criancas
drop policy if exists criancas_select on public.criancas;
-- Compara terapeuta_id direto (em vez de tem_acesso): no insert ... returning
-- a linha nova ainda não é visível para a consulta dentro da função.
create policy criancas_select on public.criancas for select using (
  terapeuta_id = auth.uid() or public.e_familia_da(id)
);
drop policy if exists criancas_insert on public.criancas;
create policy criancas_insert on public.criancas for insert with check (
  terapeuta_id = auth.uid() and public.e_terapeuta()
);
drop policy if exists criancas_update on public.criancas;
create policy criancas_update on public.criancas for update
  using (terapeuta_id = auth.uid()) with check (terapeuta_id = auth.uid());
drop policy if exists criancas_delete on public.criancas;
create policy criancas_delete on public.criancas for delete using (terapeuta_id = auth.uid());

-- familia_crianca: só leitura; o vínculo nasce em aceitar_convite().
-- O terapeuta pode remover uma família da criança.
drop policy if exists fc_select on public.familia_crianca;
create policy fc_select on public.familia_crianca for select using (
  familia_id = auth.uid() or public.e_terapeuta_da(crianca_id)
);
drop policy if exists fc_delete on public.familia_crianca;
create policy fc_delete on public.familia_crianca for delete using (public.e_terapeuta_da(crianca_id));

-- convites: só o terapeuta da criança. A família nunca lê a tabela — usa
-- ver_convite()/aceitar_convite(), que só revelam o necessário.
drop policy if exists convites_select on public.convites;
create policy convites_select on public.convites for select using (public.e_terapeuta_da(crianca_id));
drop policy if exists convites_insert on public.convites;
create policy convites_insert on public.convites for insert with check (
  criado_por = auth.uid() and public.e_terapeuta_da(crianca_id)
);
drop policy if exists convites_delete on public.convites;
create policy convites_delete on public.convites for delete using (public.e_terapeuta_da(crianca_id));

-- programas, sessoes, tarefas: terapeuta escreve, família lê.
drop policy if exists programas_select on public.programas;
create policy programas_select on public.programas for select using (public.tem_acesso(crianca_id));
drop policy if exists programas_write on public.programas;
create policy programas_write on public.programas for all
  using (public.e_terapeuta_da(crianca_id)) with check (public.e_terapeuta_da(crianca_id));

drop policy if exists sessoes_select on public.sessoes;
create policy sessoes_select on public.sessoes for select using (public.tem_acesso(crianca_id));
drop policy if exists sessoes_write on public.sessoes;
create policy sessoes_write on public.sessoes for all
  using (public.e_terapeuta_da(crianca_id))
  with check (public.e_terapeuta_da(crianca_id) and terapeuta_id = auth.uid());

drop policy if exists registros_select on public.registros;
create policy registros_select on public.registros for select using (
  exists (select 1 from public.sessoes s where s.id = sessao_id and public.tem_acesso(s.crianca_id))
);
drop policy if exists registros_write on public.registros;
create policy registros_write on public.registros for all
  using (exists (select 1 from public.sessoes s where s.id = sessao_id and public.e_terapeuta_da(s.crianca_id)))
  with check (
    exists (
      select 1 from public.sessoes s
      join public.programas p on p.id = programa_id and p.crianca_id = s.crianca_id
      where s.id = sessao_id and public.e_terapeuta_da(s.crianca_id)
    )
  );

drop policy if exists tarefas_select on public.tarefas;
create policy tarefas_select on public.tarefas for select using (public.tem_acesso(crianca_id));
drop policy if exists tarefas_write on public.tarefas;
create policy tarefas_write on public.tarefas for all
  using (public.e_terapeuta_da(crianca_id)) with check (public.e_terapeuta_da(crianca_id));

-- comportamentos: o terapeuta gerencia; a família só enxerga os liberados e ativos.
-- ocorrencias: só o terapeuta (a família usa comportamentos_familia(), que devolve
-- apenas totais por dia, sem as anotações).
drop policy if exists comportamentos_select on public.comportamentos;
create policy comportamentos_select on public.comportamentos for select using (
  public.e_terapeuta_da(crianca_id)
  or (public.tem_acesso(crianca_id) and visivel_familia and ativo)
);
drop policy if exists comportamentos_write on public.comportamentos;
create policy comportamentos_write on public.comportamentos for all
  using (public.e_terapeuta_da(crianca_id)) with check (public.e_terapeuta_da(crianca_id));

drop policy if exists ocorrencias_write on public.ocorrencias;
create policy ocorrencias_write on public.ocorrencias for all
  using (exists (
    select 1 from public.comportamentos b
    where b.id = comportamento_id and public.e_terapeuta_da(b.crianca_id)
  ))
  with check (exists (
    select 1 from public.comportamentos b
    where b.id = comportamento_id and public.e_terapeuta_da(b.crianca_id)
  ));

-- mensagens: os dois lados leem e escrevem, sempre em nome próprio.
drop policy if exists mensagens_select on public.mensagens;
create policy mensagens_select on public.mensagens for select using (public.tem_acesso(crianca_id));
drop policy if exists mensagens_insert on public.mensagens;
create policy mensagens_insert on public.mensagens for insert with check (
  autor_id = auth.uid() and public.tem_acesso(crianca_id)
);

-- ---------------------------------------------------------------- funções do app

-- Mostra para quem abriu o link só o primeiro nome da criança e se o convite
-- ainda vale — nada além disso, mesmo sem login.
create or replace function public.ver_convite(t uuid)
returns table (primeiro_nome text, valido boolean)
language sql stable security definer set search_path = public as $$
  select split_part(c.nome, ' ', 1),
         (cv.usado_em is null and cv.expira_em > now())
  from public.convites cv
  join public.criancas c on c.id = cv.crianca_id
  where cv.token = t;
$$;

create or replace function public.aceitar_convite(t uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  cv public.convites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'login necessário';
  end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and papel = 'familia') then
    raise exception 'esta conta não é de família';
  end if;

  select * into cv from public.convites where token = t for update;
  if not found or cv.usado_em is not null or cv.expira_em <= now() then
    raise exception 'convite inválido ou expirado';
  end if;

  insert into public.familia_crianca (crianca_id, familia_id)
  values (cv.crianca_id, auth.uid())
  on conflict do nothing;

  update public.convites set usado_em = now(), usado_por = auth.uid() where token = t;
  return cv.crianca_id;
end;
$$;

-- A família só marca/desmarca "feita" e conta como foi; título e instruções
-- ficam intocados. Desmarcar limpa o que foi contado. Chamadas antigas, só com
-- (tarefa, feita), continuam valendo — os outros parâmetros são opcionais.
create or replace function public.marcar_tarefa(
  tarefa uuid,
  feita boolean,
  vezes integer default null,
  como_foi text default null,
  obs text default null
)
returns void
language plpgsql security definer set search_path = public as $$
declare
  c uuid;
begin
  select crianca_id into c from public.tarefas where id = tarefa;
  if c is null or not public.tem_acesso(c) then
    raise exception 'tarefa não encontrada';
  end if;
  if como_foi is not null and como_foi not in ('facil', 'com_ajuda', 'dificil') then
    raise exception 'valor inválido';
  end if;
  if vezes is not null and vezes not between 1 and 200 then
    raise exception 'valor inválido';
  end if;
  update public.tarefas
     set concluida_em = case when feita then now() else null end,
         concluida_por = case when feita then auth.uid() else null end,
         vezes = case when feita then marcar_tarefa.vezes else null end,
         como_foi = case when feita then marcar_tarefa.como_foi else null end,
         obs_familia = case when feita then left(coalesce(obs, ''), 1000) else '' end
   where id = tarefa;
end;
$$;

-- Resumo diário (últimos 90 dias) dos comportamentos liberados para a família:
-- frequência = nº de episódios; duração = soma dos segundos. Sem anotações.
create or replace function public.comportamentos_familia(crianca uuid)
returns table (comportamento_id uuid, data date, total integer)
language sql stable security definer set search_path = public as $$
  select o.comportamento_id,
         o.data,
         (case when b.tipo = 'frequencia' then count(*) else coalesce(sum(o.segundos), 0) end)::integer
  from public.ocorrencias o
  join public.comportamentos b on b.id = o.comportamento_id
  where b.crianca_id = crianca
    and b.visivel_familia
    and b.ativo
    and public.tem_acesso(crianca)
    and o.data >= ((now() at time zone 'America/Sao_Paulo')::date - 90)
  group by o.comportamento_id, o.data, b.tipo
  order by o.data;
$$;

-- A versão antiga (2 parâmetros) fica ambígua ao lado da nova.
drop function if exists public.marcar_tarefa(uuid, boolean);

revoke all on function public.ver_convite(uuid) from public;
revoke all on function public.aceitar_convite(uuid) from public;
revoke all on function public.marcar_tarefa(uuid, boolean, integer, text, text) from public;
grant execute on function public.ver_convite(uuid) to anon, authenticated;
grant execute on function public.aceitar_convite(uuid) to authenticated;
grant execute on function public.marcar_tarefa(uuid, boolean, integer, text, text) to authenticated;
revoke all on function public.comportamentos_familia(uuid) from public;
grant execute on function public.comportamentos_familia(uuid) to authenticated;

-- ================================================================ v2: perfil público e biblioteca
-- Pode rodar o arquivo inteiro de novo; tudo abaixo também é idempotente.

-- ---------------------------------------------------------------- perfil público do terapeuta
alter table public.profiles add column if not exists slug text;
alter table public.profiles add column if not exists registro text not null default '';
alter table public.profiles add column if not exists cidade text not null default '';
alter table public.profiles add column if not exists abordagem text not null default '';
alter table public.profiles add column if not exists bio text not null default '';
alter table public.profiles add column if not exists formacao text not null default '';
alter table public.profiles add column if not exists whatsapp text not null default '';
alter table public.profiles add column if not exists publico boolean not null default false;

create unique index if not exists profiles_slug_idx on public.profiles (slug);

alter table public.profiles drop constraint if exists profiles_campos_publicos_check;
alter table public.profiles add constraint profiles_campos_publicos_check check (
  (slug is null or slug ~ '^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$')
  and char_length(registro) <= 40
  and char_length(cidade) <= 120
  and char_length(abordagem) <= 300
  and char_length(bio) <= 3000
  and char_length(formacao) <= 3000
  and whatsapp ~ '^([0-9]{12,13})?$'
);

-- Sem policy de update em profiles (o papel nunca muda): o terapeuta edita
-- só os campos públicos, por esta função.
create or replace function public.salvar_perfil(
  p_nome text, p_slug text, p_registro text, p_cidade text, p_abordagem text,
  p_bio text, p_formacao text, p_whatsapp text, p_publico boolean
)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.e_terapeuta() then
    raise exception 'apenas terapeutas têm perfil público';
  end if;
  update public.profiles
     set nome = left(coalesce(p_nome, ''), 120),
         slug = nullif(p_slug, ''),
         registro = coalesce(p_registro, ''),
         cidade = coalesce(p_cidade, ''),
         abordagem = coalesce(p_abordagem, ''),
         bio = coalesce(p_bio, ''),
         formacao = coalesce(p_formacao, ''),
         whatsapp = coalesce(p_whatsapp, ''),
         publico = coalesce(p_publico, false) and nullif(p_slug, '') is not null
   where id = auth.uid();
end;
$$;

-- O que qualquer visitante (sem login) pode ver de um perfil publicado.
create or replace function public.perfil_publico(s text)
returns table (nome text, registro text, cidade text, abordagem text, bio text, formacao text, whatsapp text)
language sql stable security definer set search_path = public as $$
  select nome, registro, cidade, abordagem, bio, formacao, whatsapp
  from public.profiles
  where slug = s and publico and papel = 'terapeuta';
$$;

-- ---------------------------------------------------------------- biblioteca de orientação
-- Material do terapeuta para as famílias. crianca_id nulo = vale para todas
-- as famílias dele. "publico" só existe para material geral e aparece no
-- perfil público — material de uma criança nunca é público.
create table if not exists public.materiais (
  id uuid primary key default gen_random_uuid(),
  terapeuta_id uuid not null references public.profiles (id) on delete cascade,
  crianca_id uuid references public.criancas (id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 160),
  texto text not null default '' check (char_length(texto) <= 10000),
  link text check (link is null or (link ~ '^https?://' and char_length(link) <= 500)),
  publico boolean not null default false,
  criado_em timestamptz not null default now(),
  check (not (publico and crianca_id is not null))
);

create index if not exists materiais_terapeuta_idx on public.materiais (terapeuta_id, criado_em);
create index if not exists materiais_crianca_idx on public.materiais (crianca_id);

create or replace function public.e_familia_do_terapeuta(t uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.familia_crianca fc
    join public.criancas c on c.id = fc.crianca_id
    where fc.familia_id = auth.uid() and c.terapeuta_id = t
  );
$$;

alter table public.materiais enable row level security;

drop policy if exists materiais_select on public.materiais;
create policy materiais_select on public.materiais for select using (
  terapeuta_id = auth.uid()
  or (crianca_id is null and public.e_familia_do_terapeuta(terapeuta_id))
  or (crianca_id is not null and public.e_familia_da(crianca_id))
);
drop policy if exists materiais_insert on public.materiais;
create policy materiais_insert on public.materiais for insert with check (
  terapeuta_id = auth.uid() and public.e_terapeuta()
  and (crianca_id is null or public.e_terapeuta_da(crianca_id))
);
drop policy if exists materiais_update on public.materiais;
create policy materiais_update on public.materiais for update
  using (terapeuta_id = auth.uid())
  with check (terapeuta_id = auth.uid() and (crianca_id is null or public.e_terapeuta_da(crianca_id)));
drop policy if exists materiais_delete on public.materiais;
create policy materiais_delete on public.materiais for delete using (terapeuta_id = auth.uid());

create or replace function public.materiais_publicos(s text)
returns table (id uuid, titulo text, texto text, link text, criado_em timestamptz)
language sql stable security definer set search_path = public as $$
  select m.id, m.titulo, m.texto, m.link, m.criado_em
  from public.materiais m
  join public.profiles p on p.id = m.terapeuta_id
  where p.slug = s and p.publico and p.papel = 'terapeuta'
    and m.publico and m.crianca_id is null
  order by m.criado_em desc
  limit 50;
$$;

revoke all on function public.salvar_perfil(text, text, text, text, text, text, text, text, boolean) from public;
revoke all on function public.perfil_publico(text) from public;
revoke all on function public.materiais_publicos(text) from public;
grant execute on function public.salvar_perfil(text, text, text, text, text, text, text, text, boolean) to authenticated;
grant execute on function public.perfil_publico(text) to anon, authenticated;
grant execute on function public.materiais_publicos(text) to anon, authenticated;

-- ================================================================ v3: escalas (ASRS-18)
-- Uma linha por aplicação. Pedido à família = linha com respostas nulas até
-- ela responder (só pela função responder_escala). A família só enxerga os
-- pedidos feitos a ela, e só o terapeuta vê o resultado calculado no app.
create table if not exists public.escalas_aplicacoes (
  id uuid primary key default gen_random_uuid(),
  crianca_id uuid not null references public.criancas (id) on delete cascade,
  escala text not null check (escala in ('asrs18')),
  respondente text not null check (respondente in ('paciente', 'familia', 'outro')),
  respostas smallint[],
  aplicado_em date,
  observacoes text not null default '' check (char_length(observacoes) <= 2000),
  solicitado_por uuid not null references public.profiles (id) on delete cascade,
  respondido_por uuid references public.profiles (id) on delete set null,
  criado_em timestamptz not null default now(),
  check ((respostas is null) = (aplicado_em is null)),
  check (
    respostas is null or (
      array_length(respostas, 1) = 18
      and array_position(respostas, null) is null
      and 0 <= all (respostas) and 4 >= all (respostas)
    )
  )
);

create index if not exists escalas_crianca_idx on public.escalas_aplicacoes (crianca_id, criado_em);

alter table public.escalas_aplicacoes enable row level security;

drop policy if exists escalas_select on public.escalas_aplicacoes;
create policy escalas_select on public.escalas_aplicacoes for select using (
  public.e_terapeuta_da(crianca_id)
  or (respondente = 'familia' and public.e_familia_da(crianca_id))
);
drop policy if exists escalas_insert on public.escalas_aplicacoes;
create policy escalas_insert on public.escalas_aplicacoes for insert with check (
  public.e_terapeuta_da(crianca_id) and solicitado_por = auth.uid()
);
drop policy if exists escalas_delete on public.escalas_aplicacoes;
create policy escalas_delete on public.escalas_aplicacoes for delete using (public.e_terapeuta_da(crianca_id));
-- Sem policy de update: respostas gravadas não mudam; a família responde pela função.

create or replace function public.responder_escala(aplicacao uuid, r smallint[])
returns void
language plpgsql security definer set search_path = public as $$
declare
  a public.escalas_aplicacoes%rowtype;
begin
  select * into a from public.escalas_aplicacoes where id = aplicacao for update;
  if not found or a.respondente <> 'familia' or not public.e_familia_da(a.crianca_id) then
    raise exception 'questionário não encontrado';
  end if;
  if a.respostas is not null then
    raise exception 'questionário já respondido';
  end if;
  update public.escalas_aplicacoes
     set respostas = r,
         aplicado_em = (now() at time zone 'America/Sao_Paulo')::date,
         respondido_por = auth.uid()
   where id = aplicacao;
end;
$$;

revoke all on function public.responder_escala(uuid, smallint[]) from public;
grant execute on function public.responder_escala(uuid, smallint[]) to authenticated;
