# SAIPBI — Sistema web multiempresa para gestão de estoque e apoio à decisão de reposição

> Sistema web desenvolvido na disciplina **Projetos Integrados II** da **Universidade de Uberaba**, voltado a pequenas e médias empresas que precisam controlar estoque, registrar vendas e compras e decidir **quando e quanto repor** cada produto, com recomendações transparentes e decisão final humana.

---

## Sumário

- [Sobre o Projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração](#configuração)
- [Execução com Docker](#execução-com-docker)
- [Módulos do Sistema](#módulos-do-sistema)
  - [Comercial](#comercial)
  - [Estoque](#estoque)
  - [Administração](#administração)
  - [Financeiro e RH (demonstração)](#financeiro-e-rh-demonstração)
- [Perfis de Acesso](#perfis-de-acesso)
- [Autenticação e Controle de Acesso](#autenticação-e-controle-de-acesso)
- [Sugestão de Compra e Inteligência Artificial](#sugestão-de-compra-e-inteligência-artificial)
- [Testes](#testes)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Limitações Conhecidas](#limitações-conhecidas)
- [Equipe](#equipe)
- [Licença](#licença)

---

## Sobre o Projeto

Pequenas e médias empresas costumam decidir compras por percepção, com planilhas desatualizadas e sem registro do motivo de cada decisão. O resultado é a combinação de **rupturas** (falta de produto) e **excessos** (capital parado).

O SAIPBI reúne em uma única aplicação o ciclo completo do estoque:

- Cadastro de produtos, categorias, clientes e fornecedores, com importação por planilha
- Razão de movimentações auditável: todo saldo é resultado de lançamentos tipados
- Vendas com baixa de estoque, estorno e relatórios comerciais
- Compras com recebimento total ou parcial
- Inventário com contagem cega
- Análises (curva ABC, histórico diário, previsão de demanda e alertas) que alimentam a **sugestão de compra**

A quantidade sugerida é sempre calculada por **regras determinísticas e versionadas**, exibidas ao usuário. A inteligência artificial (via **OpenRouter**) apenas **explica** recomendações e responde perguntas sobre dados já calculados — nunca altera quantidades. Cada recomendação guarda um retrato dos dados, a decisão do gestor (aceitar, ajustar ou rejeitar) e a compra gerada.

O sistema é **multiempresa**: cada empresa enxerga apenas os próprios dados, com isolamento garantido pela API e comprovado por testes automatizados.

Este repositório contém o **frontend** (SPA em React). A API fica no repositório [Backend_SAIPBI](https://github.com/eubob/Backend_SAIPBI).

---

## Funcionalidades

- Login com e-mail e senha, opção "Lembrar de mim" e menus gerados conforme o perfil
- Três perfis de acesso (Administrador, Gestor e Operador) com autorização validada na API
- Isolamento multiempresa: o `empresa_id` vem sempre do token, nunca do corpo da requisição
- Cadastro de categorias com regras de estoque herdáveis (mínimo, máximo, segurança e dias de cobertura)
- Cadastro de produtos com SKU único por empresa e vínculo a fornecedores (prazo, lote mínimo, múltiplo, custo e fornecedor principal)
- Importação de produtos por planilha `.xlsx` ou `.csv`, com prévia por linha antes de gravar (até 1.000 linhas)
- Exclusão lógica de cadastros (inativação), preservando o histórico
- Registro de vendas com baixa de saldo, cliente opcional e proteção contra envio duplicado (chave de idempotência)
- Estorno de venda com motivo, devolvendo o saldo uma única vez
- Ajustes de estoque (entrada, saída, contagem e saldo inicial) com motivo padronizado e auditoria
- Detecção de saldo divergente do razão, com bloqueio de operações e reconciliação pelo Administrador
- Inventário por escopo (todos, categoria ou produtos), contagem cega para o Operador, decisões e acurácia no fechamento
- Pedidos de compra manuais ou gerados a partir da sugestão (um pedido por fornecedor)
- Recebimento total ou parcial e cancelamento de compras
- Sugestão de compra com ponto de pedido, estoque alvo, prioridade, motivos e avisos
- Registro de recomendações com retrato dos dados, hash SHA-256, versão da fórmula e validade de 6 horas
- Explicação da recomendação por IA, validada, com alternativa por regras quando o provedor falha
- Avaliação humana das explicações (aderência, correção, clareza, ausência de invenção e utilidade)
- Painel executivo, curva ABC de estoque (receita, quantidade ou custo) e histórico diário de estoque
- Previsão de demanda comparando quatro métodos estatísticos com avaliação retroativa
- Central de alertas (sem estoque, abaixo do mínimo, acima do máximo, compra sugerida, reposição próxima, saldo divergente e compra atrasada)
- Relatório comercial, vendas por período, desempenho por vendedor e curva ABC comercial (produto, cliente e vendedor)
- Assistente de estoque e relatório comercial com IA
- Auditoria de todas as escritas, com omissão automática de dados sensíveis
- Simulação de acesso: o Administrador vê o sistema como outro usuário, somente leitura
- Parâmetros configuráveis por empresa e ajuda contextual em cada tela

---

## Tecnologias

### Frontend (este repositório)

| Tecnologia | Uso |
|---|---|
| React 19 + Vite 8 | Interface em componentes e build de produção |
| React Router 7 | Rotas protegidas por permissão e carregamento sob demanda (`React.lazy`) |
| PrimeReact 10 + PrimeIcons | Tabelas, formulários, diálogos e componentes de interface, com localização em português |
| Axios | Requisições HTTP com instância customizada e interceptor de token |
| Recharts | Gráficos de painéis e relatórios |
| lucide-react | Ícones complementares |
| ESLint | Análise estática do código |

Leitura de `.xlsx` e `.csv` é feita no próprio navegador (`src/utils/planilha.js`), sem bibliotecas externas.

### Backend ([repositório separado](https://github.com/eubob/Backend_SAIPBI))

| Tecnologia | Uso |
|---|---|
| Node.js + Express 5 | API REST sob o prefixo `/api/v1` |
| Sequelize 6 + sequelize-cli | ORM, transações, migrations e seeders |
| MySQL 8 | Banco de dados relacional (25 tabelas) |
| jsonwebtoken + bcryptjs | Autenticação JWT e hash de senhas |
| node:test | Testes unitários e de integração |
| OpenRouter | Modelos de linguagem para explicações e assistentes (opcional) |

---

## Pré-requisitos

- **Node.js** 20.19+ ou 22.12+ (exigência do Vite; validado com a versão 26)
- **MySQL** 8 em execução
- Backend do SAIPBI configurado e em execução (repositório separado)
- Navegador atual (Chrome, Edge ou Firefox)
- Opcional: chave da API do **OpenRouter** para os recursos de IA
- Opcional: **Docker** com Docker Compose, para subir tudo com um comando

---

## Instalação

### 1. Backend

```bash
# Clone o repositório
git clone https://github.com/eubob/Backend_SAIPBI.git
cd Backend_SAIPBI

# Instale as dependências
npm install

# Configure o ambiente (ver seção Configuração)
cp .env.example .env

# Crie as tabelas e os dados iniciais
npm run db:migrate
npm run db:seed

# Opcional: dados sintéticos de 24 meses para demonstração
npm run db:seed:dev

# Inicie a API (http://localhost:3000/api/v1)
npm run dev
```

### 2. Frontend

```bash
# Clone o repositório
git clone https://github.com/eubob/Frontend_SAIPBI.git
cd Frontend_SAIPBI

# Instale as dependências
npm install

# Inicie em desenvolvimento (http://localhost:5173)
npm run dev

# Build para produção
npm run build
```

> O banco precisa existir antes das migrations: `CREATE DATABASE Saipbi CHARACTER SET utf8mb4;`. O seeder cria uma empresa de demonstração e os usuários `admin@saipbi.local`, `gestor@saipbi.local` e `operador@saipbi.local`, com senha de desenvolvimento definida no seeder. Altere as senhas antes de qualquer uso fora do ambiente local.

---

## Configuração

### Frontend

Crie um arquivo `.env` na raiz do frontend com base no `.env.example`:

```env
VITE_API_URL=http://localhost:3000
```

O prefixo `/api/v1` é acrescentado automaticamente pelo `AxiosInstance`.

### Backend

Principais variáveis do `.env` do backend (valores de exemplo):

```env
PORT=3000
ORIGIN=http://localhost:5173
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=saipbi
DB_PASSWORD=troque-esta-senha
DB_NAME=Saipbi

JWT_SECRET=gere-um-segredo-longo-e-aleatorio
JWT_EXPIRES_IN=1d
BCRYPT_ROUNDS=10

# IA (opcional). Sem chave, as rotas de IA respondem 503 e as explicações usam regras.
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
```

`ORIGIN` deve ser exatamente o endereço em que o frontend está rodando, pois o CORS só aceita essa origem. Nunca versione o `.env` com valores reais.

---

## Execução com Docker

Na pasta que contém os dois repositórios (`Backend_SAIPBI` e `Frontend_SAIPBI`) há um `docker-compose.yml` que sobe **MySQL + API + interface**:

```bash
# Copie o modelo e preencha senhas e segredo JWT
cp .env.docker.example .env

# Construa e suba os containers
docker compose up -d --build
```

| Serviço | Endereço |
|---|---|
| Interface (Nginx) | http://localhost:8080 |
| API | http://localhost:3000/api/v1 |
| MySQL | localhost:3307 |

Ao iniciar, o container da API aplica as migrations e os seeders automaticamente (ambos idempotentes). Para carregar os dados sintéticos de demonstração, use `RUN_SEED_DEV=true` com `NODE_ENV=development` no `.env`.

---

## Módulos do Sistema

Após o login, o usuário escolhe o módulo de trabalho (**Comercial** ou **Estoque**). Os menus e as telas exibidos dependem do perfil.

---

### Comercial

#### Visão Geral

Indicadores do período (vendas, faturamento, ticket médio, clientes identificados e estornos), comparação com o período anterior e faturamento diário.

#### Vendas e Nova Venda

Registro de venda com um ou mais itens (até 100), cliente opcional e baixa imediata do estoque. O botão de confirmação usa uma chave de idempotência: reenviar a mesma venda não gera lançamento duplicado. A lista de vendas permite consultar o detalhe e, para a gestão, **estornar** a venda com motivo.

#### Clientes, Produtos e Categorias

Cadastros compartilhados com o módulo de Estoque. Todos os perfis consultam; Administrador e Gestor incluem, editam e inativam.

#### Relatórios

| Relatório | Descrição |
|---|---|
| **Vendas por Período** | Faturamento diário, comparação com o período anterior, produtos e clientes de maior faturamento (até 366 dias). |
| **Desempenho por Vendedor** | Vendas por usuário que registrou a venda. |
| **Curva ABC Comercial** | Classificação de produtos, clientes ou vendedores pela receita; vendas sem identificação aparecem à parte. |
| **Relatório com IA** | Análise textual do período gerada a partir dos indicadores calculados pelo sistema. |

---

### Estoque

#### Visão Geral e Painel Executivo

A tela inicial do módulo é o **Dashboard de Estoque** para a gestão e a **Minha Rotina** para o Operador, com o que precisa de atenção no dia. O **Painel Executivo** consolida indicadores de estoque, vendas, compras e riscos do período.

#### Produtos, Categorias e Fornecedores

Cadastro de produtos com SKU, unidade, preço, custo e regras de estoque. Regras vazias **herdam** da categoria e, depois, da empresa; zero é um valor explícito. Cada produto pode ter vários fornecedores, com prazo, lote mínimo, múltiplo de compra, custo e um fornecedor principal.

#### Importar Produtos

Leitura de planilha `.xlsx` ou `.csv` no navegador, com modelo para download. A primeira etapa mostra, por linha, se o produto será **criado**, **atualizado**, ficará **sem alteração** ou tem **erro**; só após a confirmação os dados são gravados. Categorias inexistentes são criadas e o saldo inicial vale apenas para produtos novos.

#### Controle de Estoque e Movimentações

Posição de cada produto (saldo, mínimo, máximo, situação e valor) e o razão de movimentações com filtros por direção, tipo, produto, período e texto. A gestão registra **ajustes** (entrada, saída, contagem ou saldo inicial) com motivo; o motivo `OUTRO` exige observação. Produtos com saldo divergente do razão ficam bloqueados até a reconciliação pelo Administrador.

#### Inventário

| Etapa | Quem | O que acontece |
|---|---|---|
| **Abrir** | Gestão | Escopo: todos os produtos, uma categoria ou produtos escolhidos. Apenas um inventário aberto por empresa. |
| **Contar** | Todos | O Operador faz a contagem **cega**, sem ver o saldo do sistema. |
| **Decidir** | Gestão | Para cada diferença: aprovar (gera ajuste), manter ou recontar. |
| **Fechar** | Gestão | Grava o resumo com acurácia e diferença em unidades e em valor. |

#### Sugestão de Compra e Decisões de Reposição

Lista os produtos que precisam de compra, com quantidade, prioridade (**ALTA**, **MÉDIA** ou **BAIXA**), motivos em texto e avisos, além das **próximas reposições** previstas. Cada item pode ser registrado como recomendação, explicado por IA, avaliado e decidido. Os itens aceitos ou ajustados geram pedidos de compra, um por fornecedor. A tela **Decisões de Reposição** mantém o histórico.

#### Compras

Pedidos manuais ou vindos da sugestão. O recebimento pode ser **total ou parcial** (situação `PARCIAL` até receber tudo) e lança as entradas no razão. A gestão pode cancelar pedidos `PEDIDA` ou `PARCIAL`, mantendo o que já foi recebido.

#### Análises

| Tela | Descrição |
|---|---|
| **Curva ABC** | Classificação por receita, quantidade ou custo, com limites A e B configuráveis. |
| **Histórico** | Série diária por produto e da empresa (saldos, entradas, saídas, ajustes e valor), reprocessável. |
| **Previsão de Demanda** | Compara média de 90 dias, média móvel de 28 dias, sazonal semanal e suavização exponencial, e indica o método de menor erro. |
| **Central de Alertas** | Ocorrências abertas e resolvidas, com filtros, reconhecimento e sincronização manual. |

O sino no topo da tela mostra os alertas atuais para todos os perfis; tipos exclusivos da gestão (como compra sugerida) não aparecem para o Operador.

---

### Administração

| Tela | Descrição |
|---|---|
| **Usuários** | Cadastro, edição, perfil e ativação. A empresa sempre mantém ao menos um Administrador ativo. Permite **simular acesso** como outro usuário (somente leitura, 1 hora). |
| **Empresa** | Dados cadastrais da empresa. |
| **Configurações** | Parâmetros por grupo (estoque, compras, análises e risco), como dias de cobertura padrão e limites da curva ABC. |
| **Auditoria** | Registro de quem fez o quê e quando, com filtros por entidade, ação, usuário, período e texto (Administrador e Gestor). |

---

### Financeiro e RH (demonstração)

As telas de **Financeiro** (contas a pagar e a receber, fluxo de caixa, lançamentos e relatórios) e de **Recursos Humanos** (colaboradores, departamentos, cargos, controle de pessoal e relatórios) são **interfaces demonstrativas** com dados fixos, identificadas por um aviso na própria tela. Não possuem API nem gravam dados.

---

## Perfis de Acesso

| Perfil | Responsabilidade | Principais permissões |
|---|---|---|
| **Administrador** | Responsável pela empresa no sistema | Tudo o que o Gestor faz, além de usuários, dados da empresa, parâmetros, reconciliação de saldo e simulação de acesso. |
| **Gestor** | Estoque, compras e vendas | Cadastros, ajustes, inventário, sugestão e decisões de reposição, compras, relatórios, análises, alertas, auditoria e IA. |
| **Operador** | Rotina de loja e depósito | Consulta de cadastros e estoque, registro de vendas, recebimento de compras e contagem de inventário. |

---

## Autenticação e Controle de Acesso

- Login com **e-mail e senha**; a API valida a senha com bcrypt e devolve um token **JWT** com validade configurável
- Com "Lembrar de mim", o token fica no `localStorage`; sem a opção, no `sessionStorage`
- O `AxiosInstance` anexa o token a todas as requisições e, ao receber **401**, limpa a sessão e volta ao login
- Rotas do frontend protegidas por **capacidades** do perfil (`src/config/permissions.js`); o menu lateral mostra apenas o que o perfil pode usar
- A API valida token, usuário ativo, empresa ativa e perfil em cada rota; operações não permitidas respondem **403**
- Durante a simulação de acesso, uma faixa no topo avisa o Administrador e qualquer escrita é recusada
- Erros da API chegam como `{ "mensagem": "..." }`, sem detalhes internos

---

## Sugestão de Compra e Inteligência Artificial

O cálculo é feito no backend (`sugestaoCompraService`) para cada produto ativo:

```
Consumo diário   = vendas líquidas dos últimos 90 dias ÷ dias observados
Posição          = saldo + compras em trânsito
Ponto de pedido  = máx(mínimo; segurança + consumo × prazo)
Estoque alvo     = máx(mínimo; segurança + consumo × (prazo + cobertura)), limitado ao máximo
Necessidade      = alvo − posição   (somente quando posição ≤ ponto de pedido)
Quantidade       = necessidade ajustada ao lote mínimo e ao múltiplo do fornecedor
```

**Exemplo (dados fictícios):** saldo 40, consumo de 3 un/dia, prazo de 10 dias, segurança 15, mínimo 20, cobertura de 15 dias, lote mínimo 24 e múltiplo 12 → ponto de pedido 45, alvo 90, necessidade 50, **quantidade sugerida 60**, prioridade **BAIXA**.

O fluxo de decisão é:

```
Sugestão calculada (regras)
        ↓
Recomendação registrada (retrato + hash + validade de 6 h)
        ↓
Explicação por IA (validada) ou por regras (se o provedor falhar)
        ↓
Avaliação humana da explicação
        ↓
Decisão do gestor: aceitar, ajustar ou rejeitar
        ↓
Pedido de compra vinculado à decisão
```

A chave do OpenRouter fica **somente no servidor**. Sem ela, o sistema continua funcionando: as rotas de IA respondem 503 e as explicações usam o texto gerado por regras.

---

## Testes

Os testes automatizados ficam no backend:

```bash
npm run test:unit         # testes unitários
npm run test:isolamento   # integração em banco <DB_NAME>_test, recriado a cada execução
npm run lint              # verificação de sintaxe
```

Os testes de integração sobem a API real com duas empresas e cobrem isolamento multiempresa, vendas, compras, estoque, inventário, histórico, curva ABC, previsão, alertas, recomendação e simulação de acesso. O banco principal não é alterado.

No frontend:

```bash
npm run lint
npm run build
```

---

## Estrutura do Projeto

```
Frontend_SAIPBI/
├── src/
│   ├── main.jsx                      # Ponto de entrada: AuthProvider e roteador
│   ├── routes/
│   │   ├── routes.jsx                # Rotas com carregamento sob demanda
│   │   ├── privateRoute.jsx          # Exige usuário autenticado
│   │   ├── RequirePermission.jsx     # Exige capacidade do perfil
│   │   └── AdminRoute.jsx            # Exclusivo do Administrador
│   ├── config/
│   │   ├── permissions.js            # Capacidades por perfil
│   │   ├── navigation.js             # Menus dos módulos
│   │   ├── ajuda.js                  # Textos da ajuda por tela
│   │   └── primeLocale.js            # Localização do PrimeReact
│   ├── contexts/                     # AuthContext
│   ├── hooks/                        # useAuth, usePermissions, useApi, useModuloAtivo
│   ├── services/
│   │   ├── AxiosInstance.js          # Instância axios com token e tratamento de 401
│   │   ├── authService.js            # Login, sessão e usuário atual
│   │   ├── parametroService.js       # Parâmetros da empresa
│   │   └── simulacao.js              # Simulação de acesso
│   ├── utils/
│   │   ├── formatters.js             # Moeda, datas e números no padrão brasileiro
│   │   └── planilha.js               # Leitura de .xlsx e .csv no navegador
│   ├── components/
│   │   ├── layout/                   # AppLayout, Sidebar, Topbar, AlertasMenu, AjudaTela, FaixaSimulacao
│   │   ├── common/                   # MasterDataCrud, ListaCadastro, PainelIA, ProductSuppliers, EstadoConsulta
│   │   ├── estoque/                  # AjusteEstoqueDialog, DecisaoReposicaoDialog, AssistenteEstoqueIA
│   │   ├── dashboard/                # Visão geral comercial e relatório com IA
│   │   └── login.jsx                 # Tela de login
│   └── pages/
│       ├── Modulos.jsx               # Escolha do módulo de trabalho
│       ├── Vendas.jsx                # Lista de vendas e estorno
│       ├── NovaVenda.jsx             # Registro de venda
│       ├── Produtos.jsx, Categorias.jsx, Clientes.jsx
│       ├── Usuarios.jsx              # Usuários e simulação de acesso
│       ├── Auditoria.jsx             # Consulta da auditoria
│       ├── relatorios/               # Vendas por período, vendedores e curva ABC comercial
│       ├── estoque/
│       │   ├── DashboardEstoque.jsx  # Minha rotina
│       │   ├── PainelExecutivo.jsx
│       │   ├── ControleEstoque.jsx   # Posição e ajustes
│       │   ├── Movimentacoes.jsx     # Razão de movimentações
│       │   ├── ImportarProdutos.jsx  # Importação por planilha
│       │   ├── SugestaoCompra.jsx    # Sugestão e recomendação
│       │   ├── DecisoesReposicao.jsx # Histórico de decisões
│       │   ├── Compras.jsx           # Pedidos, recebimento e cancelamento
│       │   ├── Inventario.jsx, InventarioDetalhe.jsx
│       │   ├── CurvaAbc.jsx, HistoricoEstoque.jsx, PrevisaoDemanda.jsx
│       │   ├── CentralAlertas.jsx
│       │   └── Fornecedores.jsx
│       ├── configuracoes/            # Empresa e Parâmetros
│       ├── financeiro/               # Interfaces demonstrativas
│       ├── rh/                       # Interfaces demonstrativas
│       └── errors/                   # 403 e 404
├── Dockerfile                        # Build com Vite e entrega com Nginx
├── nginx.conf                        # Fallback de rotas da SPA
├── .env.example
└── README.md
```

---

## Limitações Conhecidas

- Não há recuperação nem troca de senha pelo próprio usuário (o link da tela de login ainda não tem implementação)
- O Operador não registra nem solicita ajustes de estoque
- A verificação de alertas ocorre na consulta ou por sincronização manual, sem agendamento
- Financeiro e RH são apenas demonstrativos
- Não há cadastro de vendedores nem metas; o vendedor é o usuário que registrou a venda
- A sugestão de compra usa o consumo médio de 90 dias; a previsão de demanda é exibida à parte
- O frontend ainda não possui testes automatizados

---

## Equipe

| Integrante | RA |
|---|---|
| Karen Sousa Ferreira | 5162774 |
| Brunno Oliveira Bernardes | 5160915 |
| Hygor Custódio dos Reis | 5162386 |

**Orientador:** Prof. Arthur Brenno Ribeiro Coelho

---

## Licença

Projeto acadêmico desenvolvido para a disciplina **Projetos Integrados II** da **Universidade de Uberaba — Uberaba/MG (2026)**.
