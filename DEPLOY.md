# Publicar o Sense Bot na Vercel (paridade com Render)

Um único URL serve **site + API + robô IA**. Contas e histórico ficam no **Supabase**.

---

## Passo 1 — SQL no Supabase (obrigatório, uma vez)

1. Abre [Supabase SQL Editor](https://supabase.com/dashboard/project/btyescbddoopbbuacyhd/sql/new)
2. Cola todo o conteúdo de `supabase/sense_bot_users.sql`
3. Clica **Run**

Isto cria:
- `sense_bot_users` — contas (login, VIP, admin)
- `sense_spot_plays` — histórico do robô SenseSpot

**Sem este passo as contas não aparecem** — a Vercel não usa ficheiros locais.

---

## Passo 2 — Variáveis na Vercel

Vercel → Project → Settings → Environment Variables:

| Variável | Valor |
|----------|--------|
| `JWT_SECRET` | string longa aleatória |
| `SUPER_ADMIN_EMAIL` | email proprietário |
| `SUPER_ADMIN_PASSWORD` | password proprietário |
| `SUPABASE_URL` | `https://btyescbddoopbbuacyhd.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | chave **service_role** (secret) |
| `CASINO_SUPABASE_URL` | igual ao SUPABASE_URL |
| `SUPABASE_KEY` | chave **anon/publishable** (casino) |
| `BACBO_GAME_ID` | `bac_bo` |
| `VITE_SIGNAL_MODE` | `poll` |

**Importante:** `SUPABASE_SERVICE_ROLE_KEY` ≠ `SUPABASE_KEY`. A service_role é secret; a anon é para o casino.

---

## Passo 3 — Deploy

Push para `main` → deploy automático.

Verificar:
```bash
curl https://bot-38bw.vercel.app/api/health
curl https://bot-38bw.vercel.app/api/db-status
```

Resposta esperada:
```json
{ "status": "ok", "storage": "supabase", "usersTable": true, "userCount": 15 }
```

Se `usersTable: false` → falta correr o SQL ou a service_role está errada.

---

## Passo 4 — Importar contas antigas (opcional)

Se tinhas contas num ficheiro local `server/data/users.json`:

```bash
npm run db:import
```

---

## Paridade Render vs Vercel

| Funcionalidade | Render | Vercel |
|----------------|--------|--------|
| Contas Supabase | ✓ | ✓ (mesma tabela) |
| Robô Bac Bo | WebSocket | Polling 3 s |
| Proprietário vê online | WS + presença | Presença (`lastSeenAt`) |
| IA activa no admin | Tempo real WS | VIP com actividade nos últimos 90 s |

---

## Local

```bash
cp .env.example .env
# preenche SUPABASE_SERVICE_ROLE_KEY
npm install
npm run db:setup
npm run dev
```
