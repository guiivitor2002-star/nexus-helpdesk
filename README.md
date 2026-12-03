# Nexus HelpDesk – desafio de hospedagem
Aplicação didática de chamados técnicos. Node.js 22+, npm, HTML, CSS e JavaScript. O projeto original usava Express; o servidor foi adaptado para node:http para permitir instalação sem dependências externas.

- Instalação: `npm ci --no-audit --no-fund`
- Execução: `npm start` (http://localhost:3000)
- Testes: `npm test`
- Render: Web Service, Node, plano gratuito, configuração em `render.yaml`.
- `PORT` (padrão 3000), `DATA_FILE` (padrão `data/chamados.json`).
- Health check: `/api/health`.

Dados permanecem no mesmo disco, mas podem desaparecer em deploys, reinícios ou suspensão de serviços com disco efêmero. Para persistência real, utilizar disco persistente ou banco externo. A versão gratuita do Render não oferece disco persistente. Somente dados fictícios: não há autenticação e as alterações são públicas. Não é adequada para produção real.

Versão 2: nova identidade visual azul-escuro e roxa, com layout responsivo. Atualização publicada automaticamente pelo Render a partir da branch main.
