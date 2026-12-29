# Sense Bot

Estatística e simulação do **Bac Bo**, por Geraldo Sense. Mostra as probabilidades reais, põe à prova os padrões
do manual e simula o que os gales fazem à banca, sempre com dinheiro fictício.

A app **não prevê resultados nem dá sinais**: cada ronda são dados novos e o histórico não a influencia.

## Páginas

| Página | O que faz | Quem vê |
|---|---|---|
| Mesa | Probabilidades, registo das rondas, o que saiu face ao esperado | Todos (rondas reais: VIP) |
| Padrões | Testa 16 regras do manual em até 1 milhão de rondas | Todos (rondas reais: VIP) |
| Banca | Simula 3000 sessões com gales e guarda limites de perda e tempo | Todos |
| Ajuda e Perfil | Perguntas frequentes e conta | Todos |
| Gestão | Contas e aprovações VIP | Admin, Gerente, Proprietário |

## Correr no computador

```bash
npm install
cp .env.example .env   # preenche o proprietário no primeiro arranque
npm run dev            # http://localhost:5173
npm test
```

## Onde está cada coisa

```
shared/bacbo/   cálculos puros: odds, patterns, backtest, bankroll, stats
src/workers/    simulações fora do ecrã principal
src/pages/      Mesa (Dashboard), Lab, Banca, Support, Profile, Admin, Auth
server/         API Express, contas e leitura das rondas (roundsFeed.js)
api/            os mesmos pontos de acesso para a Vercel
test/           testes dos cálculos
```

Para acrescentar um padrão, junta uma entrada em `shared/bacbo/patterns.js`; aparece logo na página Padrões.

## Números de referência

| Aposta | Probabilidade | Retorno |
|---|---|---|
| Azul ou Vermelho | 44,37% | 98,87% |
| Empate | 11,27% | 95,52% |

Com 3 gales, apostar ao acaso acerta 90,4% das entradas. Uma falha completa custa 15 apostas base.
