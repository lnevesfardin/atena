# Atena

Portal para famílias acompanharem a terapia ABA da criança. A clínica registra; a família vê.

- **Terapeuta:** cadastra a criança, gera o link de convite para a família, cria objetivos de ensino, registra cada sessão (acertos, tentativas, nível de ajuda e um resumo para a família), envia tarefas para casa e conversa com a família.
- **Família:** entra pelo convite e vê o progresso de cada objetivo em gráfico, o resumo das sessões em linguagem simples, marca as tarefas feitas, lê os materiais de orientação e conversa com a equipe.
- **Biblioteca para famílias** (`/terapeuta/materiais`): textos, vídeos e PDFs de orientação para todas as famílias ou só para uma; os gerais podem ir também para o perfil público.
- **Perfil público** (`/p/<endereço>`): página aberta do terapeuta com formação, abordagem, botão de WhatsApp e material informativo. Nunca mostra dados de crianças.
- **Escalas — ASRS-18** (`/terapeuta/criancas/<id>/escalas`): triagem de TDAH em adultos (OMS v1.1). O terapeuta aplica na hora ou pede para a família responder pelo portal; o sistema calcula a Parte A (triagem, ≥ 4), as contagens por domínio e o escore total, com histórico. A família não vê o resultado.

Stack: Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind 4, Supabase (Auth + Postgres com RLS), Zod.

## Como colocar no ar

1. **Supabase:** crie um projeto em supabase.com. No **SQL Editor**, cole e rode todo o arquivo `supabase/schema.sql`. Ele pode ser rodado de novo sem problema.
2. **URLs de autenticação:** em *Authentication → URL Configuration*, coloque a URL do site em *Site URL* e adicione `https://SEU-DOMINIO/auth/callback` em *Redirect URLs*.
3. **Variáveis:** copie `.env.example` para `.env.local` e preencha com a URL e a chave `anon` do projeto (*Project Settings → API*). Na Vercel, cadastre as mesmas duas variáveis.
4. **Rodar localmente:** `npm install` e depois `npm run dev`.

## Cadastro de terapeuta (código de acesso)

Quem cria conta de terapeuta precisa de um código de acesso, conferido pelo banco (não só pela tela). O banco guarda só o hash do código. Sem código cadastrado, ninguém consegue criar conta de terapeuta. Para definir ou trocar o código, rode no SQL Editor (troque `NOVO-CODIGO`; maiúsculas e minúsculas não importam):

```sql
insert into public.config (chave, valor)
values ('hash_codigo_terapeuta', encode(sha256(convert_to(lower(trim('NOVO-CODIGO')), 'UTF8')), 'hex'))
on conflict (chave) do update set valor = excluded.valor;
```

Famílias não usam esse código: entram pelo link de convite, que é de uso único.

## Segurança e LGPD

A barreira de acesso está no banco (RLS em todas as tabelas), não só nas telas:

- o terapeuta só vê as crianças que ele mesmo cadastrou;
- a família só lê as crianças a que foi ligada por convite (de uso único, vale 14 dias) e só escreve mensagens e "tarefa feita";
- quem abre um convite sem login vê apenas o primeiro nome da criança.
