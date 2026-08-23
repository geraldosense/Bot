# Publicar o Sense Bot na Vercel (paridade com Render)

Um único URL serve **site + API + robô IA**. Contas e histórico ficam no **Supabase** (como no Render).

---

## Deploy na Vercel

1. **GitHub** — repo `geraldosense/Bot`
2. **Vercel** → Import project → lê `vercel.json` automaticamente
3. **Variáveis de ambiente** (obrigatórias):

| Variável | Valor |
|----------|--------|
| `JWT_SECRET` | string longa aleatória |
| `SUPER_ADMIN_EMAIL` | email admin |
| `SUPER_ADMIN_PASSWORD` | password admin |
| `SUPABASE_URL` | URL Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | chave **service_role** |
| `CASINO_SUPABASE_URL` | URL casino (pode ser igual) |
| `SUPABASE_KEY` | chave anon/public casino |
| `BACBO_GAME_ID` | `bac_bo` |
| `VITE_SIGNAL_MODE` | `poll` |

4. **SQL Supabase** (uma vez):
   - `supabase/sense_bot_users.sql`
   - `supabase/sense_spot_plays.sql`

5. Push para `main` → deploy automático

---

## Paridade Render vs Vercel

| Funcionalidade | Render | Vercel |
|----------------|--------|--------|
| Login / registo / contas | Supabase | Supabase (mesmas contas) |
| Painel VIP + Bac Bo | ✓ | ✓ |
| Sinais ao vivo | WebSocket | Polling 3 s |
| Histórico SenseSpot | ✓ | ✓ |
| Admin (VIP, membros) | ✓ | ✓ |
| Utilizadores IA activos (WS) | Tempo real | Via presença/login |

---

## Notas

- **Contas antigas** continuam no Supabase — login com o mesmo email/password
- Plano Vercel Hobby: funções até **10 s** (suficiente com sync optimizado)
- Sem `SUPABASE_SERVICE_ROLE_KEY` → contas não persistem (obrigatório)

---

## Local (desenvolvimento)

```bash
npm install
npm run dev
```

Render/local usam WebSocket; Vercel usa `VITE_SIGNAL_MODE=poll` em produção.
