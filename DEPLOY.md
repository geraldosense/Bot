# Publicar o Sense Bot na Vercel (paridade com Render)

Um único URL serve **site + API**. As contas ficam no **Supabase**.

---

## Passo 1 — SQL no Supabase (obrigatório, uma vez)

1. Abre [Supabase SQL Editor](https://supabase.com/dashboard/project/btyescbddoopbbuacyhd/sql/new)
2. Cola todo o conteúdo de `supabase/sense_bot_users.sql`
3. Clica **Run**

Isto cria `sense_bot_users` (contas). A tabela `sense_spot_plays`, do robô antigo, já não é usada.

**Sem este passo as contas não aparecem** — a Vercel não usa ficheiros locais.

---

## Passo 2 — Variáveis na Vercel

Vercel → Project → Settings → Environment Variables:

| Variável | Valor |
|----------|--------|
| `JWT_SECRET` | string longa aleatória. **Sem ela, o servidor não arranca** |
| `SUPER_ADMIN_EMAIL` | email proprietário |
| `SUPER_ADMIN_PASSWORD` | password proprietário |
| `SUPABASE_URL` | `https://btyescbddoopbbuacyhd.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | chave **service_role** (secret) |
| `CASINO_SUPABASE_URL` | opcional: projecto com as rondas da mesa |
| `CASINO_SUPABASE_KEY` | opcional: chave **publishable** desse projecto |
| `BACBO_GAME_ID` | `bac_bo` |
| `VITE_SIGNAL_MODE` | `poll` |

**Importante:** `SUPABASE_SERVICE_ROLE_KEY` ≠ `CASINO_SUPABASE_KEY`. A service_role é secreta. Sem as duas variáveis `CASINO_`, a mesa mostra rondas simuladas.

---

## Passo 3 — Deploy

Push para `main` → deploy automático.

Verificar:
```bash
curl https://bot-38bw.vercel.app/api/health
```

Resposta esperada:
```json
{ "status": "ok", "storage": "supabase", "usersTable": true, "userCount": 15, "table": "live" }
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
| Mesa ao vivo | WebSocket | Pedido a cada 5 s |
| Proprietário vê online | WS + presença | Presença (`lastSeenAt`) |
| Quem está na mesa (gestão) | Tempo real WS | VIP com actividade nos últimos 90 s |

---

## Local

```bash
cp .env.example .env
# preenche SUPABASE_SERVICE_ROLE_KEY
npm install
npm run db:setup
npm run dev
```
