# Sense Bot

Estatística e simulação do **Bac Bo**, por Geraldo Sense. Regista as rondas e mostra o que os padrões do
manual teriam feito, sempre com dinheiro fictício.

A app **não prevê resultados nem dá sinais**: cada ronda são dados novos e o histórico não a influencia.

## Páginas

| Página | O que faz | Quem vê |
|---|---|---|
| Entradas | Registo das rondas e histórico do que cada padrão teria jogado, com o resultado | Todos (rondas da mesa: VIP) |
| Como funciona | O que a app faz, as probabilidades e o custo dos gales | Todos |
| Perfil | Dados da conta e data de entrada | Todos |
| Gestão | Tabela de percentagens do site, contas e aprovações VIP | Admin, Gerente, Proprietário |

## Correr no computador

```bash
npm install
cp .env.example .env   # preenche o proprietário no primeiro arranque
npm run dev            # http://localhost:5173
npm test
```

## Onde está cada coisa

```
shared/bacbo/   cálculos puros: odds, patterns, backtest, stats
src/pages/      Entradas (Dashboard), Como funciona (Support), Profile, Admin, Auth
server/         API Express, contas e leitura das rondas (roundsFeed.js)
api/            os mesmos pontos de acesso para a Vercel
test/           testes dos cálculos
```

Para acrescentar um padrão, junta uma entrada em `shared/bacbo/patterns.js`; entra logo no histórico.

## Números de referência

| Aposta | Probabilidade | Retorno |
|---|---|---|
| Azul ou Vermelho | 44,37% | 98,87% |
| Empate | 11,27% | 95,52% |

Com 3 gales, apostar ao acaso acerta 90,4% das entradas. Uma falha completa custa 15 apostas base.
