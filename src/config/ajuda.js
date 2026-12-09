/**
 * Ajuda de cada tela, aberta pelo botão "?" do cabeçalho.
 * Chave: caminho exato da rota. Cada entrada diz para que a tela serve,
 * o que dá para fazer nela e, quando útil, uma dica.
 */

const PRODUTOS = {
  titulo: "Produtos",
  objetivo: "Cadastro dos itens vendidos e controlados no estoque.",
  itens: [
    "Cada produto tem SKU, unidade, preço de venda e custo de referência.",
    "Mínimo, máximo, estoque de segurança e dias de cobertura podem ficar vazios: aí valem os da categoria ou da empresa.",
    "O saldo não é editado aqui: ele só muda por venda, recebimento de compra ou ajuste.",
  ],
};

const CATEGORIAS = {
  titulo: "Categorias",
  objetivo: "Agrupa produtos e define regras de estoque padrão para eles.",
  itens: [
    "As regras da categoria valem para os produtos que não têm regra própria.",
    "Uma categoria em uso por produtos não pode ser excluída.",
  ],
};

export const AJUDA = {
  // ----------------------------------------------------------- Comercial
  "/app/comercial": {
    titulo: "Visão Geral Comercial",
    objetivo: "Resumo das vendas do período comparado ao período anterior de mesmo tamanho.",
    itens: [
      "Escolha as datas e clique em Gerar relatório; sem datas, valem os últimos 30 dias.",
      "Faturamento é a soma de quantidade × preço das vendas registradas. Estornos ficam fora e aparecem à parte.",
      "A variação em verde ou vermelho compara com o período anterior; sem vendas antes, não há comparação.",
      "Vendedor é o usuário que registrou a venda.",
      "O botão Saipb.IA gera um relatório escrito sobre esses números.",
    ],
  },
  "/app/comercial/vendas": {
    titulo: "Vendas",
    objetivo: "Lista das vendas registradas e estornadas, com cliente, vendedor e valor.",
    itens: [
      "Filtre por período e situação; abra a linha pela seta para ver os itens.",
      "Estornar devolve as quantidades ao estoque e mantém a venda no histórico como estornada (só Administrador e Gestor).",
      "Toda venda e estorno ficam no histórico de movimentações e na auditoria.",
    ],
  },
  "/app/comercial/nova-venda": {
    titulo: "Nova venda",
    objetivo: "Registra uma venda e baixa o estoque na hora.",
    itens: [
      "Escolha o cliente (opcional) e adicione os produtos com a quantidade.",
      "O preço vem do cadastro e pode ser alterado item a item.",
      "A venda é recusada se algum produto não tiver saldo suficiente, a menos que a empresa permita saldo negativo em Parâmetros.",
      "Se a conexão cair e você enviar de novo, a mesma venda não é registrada duas vezes.",
    ],
  },
  "/app/comercial/clientes": {
    titulo: "Clientes",
    objetivo: "Cadastro de clientes usados nas vendas.",
    itens: ["Informar o cliente na venda permite ver os principais clientes nos relatórios e na Curva ABC comercial."],
  },
  "/app/comercial/vendedores": {
    titulo: "Desempenho por Vendedor",
    objetivo: "Quanto cada usuário vendeu no período.",
    itens: [
      "Vendedor é quem registrou a venda no sistema; não há metas cadastradas.",
      "A tabela mostra vendas, faturamento, ticket médio, participação no total e estornos.",
      "Vendas antigas sem usuário aparecem como \"Sem usuário registrado\".",
    ],
  },
  "/app/comercial/produtos": PRODUTOS,
  "/app/comercial/categorias": CATEGORIAS,
  "/app/comercial/relatorios": {
    titulo: "Relatórios",
    objetivo: "Atalhos para os relatórios comerciais, todos calculados a partir das vendas registradas.",
    itens: [
      "Vendas por Período: faturamento diário, produtos e clientes.",
      "Desempenho por Vendedor: resultado de cada usuário que vende.",
      "Curva ABC Comercial: quem concentra o faturamento.",
    ],
  },
  "/app/comercial/relatorios/vendas-periodo": {
    titulo: "Vendas por Período",
    objetivo: "Detalha o faturamento de cada dia e o que mais vendeu no período.",
    itens: [
      "Dias sem venda aparecem zerados no gráfico, para não esconder quedas.",
      "Produtos mais vendidos: top 10 por faturamento, com a participação no total.",
      "Principais clientes: só vendas com cliente informado.",
    ],
  },
  "/app/comercial/relatorios/curva-abc": {
    titulo: "Curva ABC Comercial",
    objetivo: "Mostra quais produtos, clientes ou vendedores concentram o faturamento.",
    itens: [
      "Escolha Produtos, Clientes ou Vendedores no seletor.",
      "Classe A: quem soma os primeiros 80% do faturamento; B: até 95%; C: o restante. Os limites ficam em Parâmetros.",
      "Vendas sem cliente (ou sem usuário) ficam fora da curva e aparecem à parte.",
    ],
    secoes: [
      {
        titulo: "Como calculamos",
        itens: [
          "Faturamento de cada produto, cliente ou vendedor = Σ quantidade × preço das vendas registradas no período (estornadas não entram).",
          "Ordenados do maior para o menor. Classe A enquanto o acumulado antes do item for menor que o limite A (padrão 80%), B enquanto for menor que o limite B (padrão 95%), e C no restante.",
          "Vendedor é o usuário que registrou a venda. Em Clientes e Vendedores só entram os que tiveram venda no período.",
        ],
      },
      {
        titulo: "Limitações",
        itens: [
          "Valores brutos, sem impostos, descontos nem margem.",
          "A classificação depende do período: janelas curtas ou atípicas mudam a curva.",
          "Vendas sem cliente ou sem vendedor identificado ficam fora da curva e aparecem à parte.",
        ],
      },
    ],
    dica: "Os clientes da classe A merecem atenção primeiro: são poucos e respondem pela maior parte do faturamento.",
  },

  // ----------------------------------------------------------- Estoque
  "/app/estoque": {
    titulo: "Visão geral do estoque",
    objetivo: "Situação atual do estoque e atalhos para as tarefas do dia.",
    itens: [
      "Os cartões mostram saldo por unidade, produtos ativos, abaixo do mínimo e sem estoque.",
      "Valor em estoque = saldo × custo de referência (valor gerencial, não contábil).",
      "Gestores têm o assistente Saipb.IA para perguntar sobre o estoque.",
    ],
  },
  "/app/estoque/painel-executivo": {
    titulo: "Painel Executivo",
    objetivo: "Acompanha a reposição de ponta a ponta: situação, recomendações, decisões, compras e qualidade das explicações da IA.",
    itens: [
      "Cada número abre a lista que o explica (Detalhes).",
      "Escolha o período no calendário; sem período, valem os últimos 30 dias.",
      "Situação agora é o retrato do momento; Desempenho no período conta os eventos entre as datas escolhidas.",
    ],
    secoes: [
      {
        titulo: "Como calculamos",
        itens: [
          "Acurácia do saldo = produtos ativos cujo saldo do cadastro bate com a soma do razão ÷ produtos ativos.",
          "Produtos sem estoque = produtos ativos com saldo ≤ 0 ÷ produtos ativos.",
          "Abaixo do mínimo = produtos ativos com saldo abaixo do mínimo efetivo (e acima de 0) ÷ produtos ativos.",
          "Recomendações decididas = recomendações do período com decisão ÷ recomendações registradas no período.",
          "Aceite sem ajuste = decisões Aceitar ÷ decisões do período (aceitar + ajustar + rejeitar).",
          "Aprovadas que viraram compra = decisões aceitar/ajustar ligadas a uma compra ÷ decisões aceitar/ajustar do período.",
          "Recebimentos no prazo = entradas recebidas até a data prevista da compra ÷ entradas do período.",
          "Explicações pelas regras = explicações geradas pelas regras (IA indisponível) ÷ explicações pedidas no período.",
          "Nota média da IA = média das notas (1 a 5) dos 5 critérios em todas as avaliações humanas do período.",
          "Fluxo de reposição: o % de cada etapa é a conversão em relação à etapa anterior.",
        ],
      },
      {
        titulo: "Limitações",
        itens: [
          "Situação e sugestão refletem o momento da consulta; os demais blocos contam eventos do período (datas em UTC).",
          "O pendente de compra atrasada continua contando como em trânsito até ser recebido ou cancelado.",
          "Indicador com denominador zero aparece sem valor (—), em vez de 0% ou 100%.",
          "A nota da IA é uma avaliação humana por amostra, não uma medida automática de qualidade.",
        ],
      },
    ],
  },
  "/app/estoque/inventario": {
    titulo: "Inventário",
    objetivo: "Conferir o estoque físico contra o sistema e corrigir as diferenças com aprovação da gestão.",
    itens: [
      "A gestão abre o inventário: todos os produtos, uma categoria ou uma lista.",
      "Quem conta digita a quantidade sem ver o saldo do sistema (contagem cega) e clica em Salvar contagens.",
      "A gestão vê a diferença de cada produto e decide: aprovar (vira ajuste de estoque com motivo Contagem), manter o saldo ou pedir recontagem.",
      "A diferença aprovada considera o saldo no momento da contagem; vendas feitas depois continuam valendo.",
      "Ao fechar, a acurácia (% de produtos que bateram) fica registrada. Produtos não contados não entram na conta.",
    ],
  },
  "/app/estoque/curva-abc": {
    titulo: "Curva ABC de estoque",
    objetivo: "Classifica todos os produtos ativos em A, B e C pela receita, quantidade ou custo vendido.",
    itens: [
      "Produtos sem venda no período ficam na classe C.",
      "A coluna Estoque agora ajuda a achar produto A sem saldo, que é prioridade de reposição.",
      "Os limites de 80% e 95% podem ser mudados em Parâmetros.",
    ],
    secoes: [
      {
        titulo: "Como calculamos",
        itens: [
          "Receita: Σ quantidade × preço unitário das vendas registradas no período (estornadas não entram).",
          "Custo: unidades vendidas no período × custo de referência atual do produto.",
          "Quantidade: unidades vendidas no período (sem converter unidades diferentes).",
          "Produtos ordenados do maior para o menor valor. Classe A enquanto o acumulado antes do produto for menor que o limite A (padrão 80%), B enquanto for menor que o limite B (padrão 95%), e C no restante.",
          "Produtos ativos sem venda no período ficam na classe C.",
        ],
      },
      {
        titulo: "Limitações",
        itens: [
          "Receita e custo são valores brutos, sem impostos, descontos nem margem.",
          "Por quantidade, somar unidades de produtos diferentes (un, cx, pct) só faz sentido se forem comparáveis.",
          "A classificação depende da janela: períodos curtos ou atípicos mudam a curva.",
          "Produtos inativos não entram; o saldo e a situação mostrados são os de agora.",
        ],
      },
    ],
  },
  "/app/estoque/historico": {
    titulo: "Histórico de Estoque",
    objetivo: "Saldo, entradas e saídas de cada dia, calculados a partir das movimentações.",
    itens: [
      "Escolha um produto para ver a evolução do saldo dele, ou deixe vazio para ver a empresa toda.",
      "O histórico é recalculado quando há movimentações novas; o Administrador pode reprocessar tudo.",
    ],
    secoes: [
      {
        titulo: "Como calculamos",
        itens: [
          "Valor do estoque no dia = soma de máx(saldo final, 0) × custo de referência atual de cada produto.",
          "Produtos sem estoque no dia = produtos com saldo final ≤ 0 (entre os que já tinham lançamento).",
          "Dias sem estoque (por produto) = dias do período com saldo final ≤ 0.",
          "Saldo médio = média do saldo final diário (negativos contam como 0).",
          "Giro no período = vendas líquidas (vendas − estornos) ÷ saldo médio.",
        ],
      },
      {
        titulo: "Limitações",
        itens: [
          "Derivado do razão: reprocesse depois de lançamentos retroativos ou importações.",
          "O valor usa o custo de referência atual do produto, não o custo da época.",
          "Dias em UTC, como o restante do sistema.",
        ],
      },
    ],
  },
  "/app/estoque/previsao": {
    titulo: "Previsão de Demanda",
    objetivo: "Estima quanto cada produto deve vender nos próximos dias. Usa estatística, não IA.",
    itens: [
      "Quatro métodos são testados no próprio histórico do produto; vale o de menor erro.",
      "Sem pelo menos 28 dias de histórico, o produto aparece como histórico insuficiente.",
      "Cobertura: por quantos dias o saldo atual deve durar, pela previsão.",
    ],
    secoes: [
      {
        titulo: "Como calculamos",
        itens: [
          "Demanda do dia = vendas − estornos registrados no estoque. Dia sem venda conta como 0; o dia de hoje não entra porque está incompleto.",
          "Avaliação: os últimos 3 blocos do horizonte escolhido são previstos usando só os dias anteriores a cada bloco e depois comparados com o que vendeu de verdade.",
          "Erro do total = |previsto − real| ÷ real em cada bloco (média dos blocos). WAPE = soma dos erros diários ÷ soma do real. Viés = (previsto − real) ÷ real.",
          "Método recomendado = o de menor erro do total. Em empate, ou sem venda nos blocos, fica a referência (média de 90 dias).",
          "Cobertura prevista = (saldo + em trânsito) ÷ previsão diária, só para produtos avaliados.",
        ],
      },
      {
        titulo: "Os quatro métodos",
        itens: [
          "Média de 90 dias (referência): média diária dos últimos 90 dias × dias do horizonte. É o consumo usado hoje na sugestão de compra.",
          "Média móvel de 28 dias: média diária dos últimos 28 dias × dias do horizonte.",
          "Sazonal semanal: cada dia futuro = média do mesmo dia da semana nas últimas 4 semanas.",
          "Suavização exponencial (α = 0,3): nível = 0,3 × demanda do dia + 0,7 × nível anterior; a previsão diária é o último nível.",
        ],
      },
      {
        titulo: "Limitações",
        itens: [
          "Dias sem estoque aparecem como demanda zero: a venda perdida não é observada e a previsão tende a subestimar produtos que faltaram.",
          "Métodos simples, sem promoções, preço, feriados ou tendência longa. Servem como linha de base auditável, não como previsão definitiva.",
          "Produtos com menos de 28 dias + o horizonte de histórico não são avaliados; a média exibida para eles não tem erro medido.",
          "Demanda intermitente (mais da metade dos dias sem venda) costuma ter erro diário alto; prefira olhar o total do período.",
          "A sugestão de compra continua usando a média de 90 dias; a previsão não altera a recomendação registrada.",
          "Dias em UTC, como o restante do sistema.",
        ],
      },
    ],
  },
  "/app/estoque/alertas": {
    titulo: "Central de Alertas",
    objetivo: "Cada problema de estoque ou compra vira uma ocorrência com histórico.",
    itens: [
      "A ocorrência abre quando a regra passa a valer e fecha sozinha quando deixa de valer.",
      "Reconhecer registra que alguém já viu o problema; não o resolve.",
      "Use Verificar agora para atualizar as ocorrências.",
    ],
    secoes: [
      {
        titulo: "Limitações",
        itens: [
          "Os alertas são verificados quando alguém abre o sininho ou a central (não há agendamento): o início registrado é a primeira verificação que viu o problema.",
          "Um problema resolvido que volta depois abre uma nova ocorrência.",
          "Reconhecer não resolve: a ocorrência só fecha quando a regra deixa de valer.",
        ],
      },
    ],
  },
  "/app/estoque/produtos": PRODUTOS,
  "/app/estoque/produtos/importar": {
    titulo: "Importar produtos",
    objetivo: "Cadastra ou atualiza muitos produtos de uma vez a partir de uma planilha .xlsx ou .csv.",
    itens: [
      "Baixe o modelo, preencha e envie: primeiro aparece uma prévia, nada é gravado.",
      "O SKU identifica o produto: se já existe, é atualizado; senão, é criado.",
      "Célula vazia mantém o valor atual. Saldo inicial só vale para produto novo.",
      "Linhas com erro são ignoradas; as válidas são gravadas juntas ao confirmar.",
    ],
  },
  "/app/estoque/categorias": CATEGORIAS,
  "/app/estoque/controle": {
    titulo: "Controle de Estoque",
    objetivo: "Saldo de cada produto, regras que valem para ele e o que está a caminho.",
    itens: [
      "A origem de cada regra (produto, categoria ou empresa) aparece ao lado do valor.",
      "Em trânsito é o que ainda falta receber de compras abertas.",
      "Gestores podem fazer ajustes de saldo com motivo; tudo fica auditado.",
    ],
  },
  "/app/estoque/sugestao-compra": {
    titulo: "Sugestão de Compra",
    objetivo: "Calcula o que comprar com base no consumo, no prazo do fornecedor e nas regras de estoque.",
    itens: [
      "Ponto de pedido: quando a posição (saldo + em trânsito) chega nele, é hora de comprar.",
      "A quantidade sugerida respeita lote mínimo e múltiplo do fornecedor.",
      "Abra a recomendação para ver a explicação e decidir: aceitar, ajustar ou rejeitar.",
      "Nada é comprado sem a sua confirmação.",
    ],
  },
  "/app/estoque/decisoes": {
    titulo: "Decisões de Reposição",
    objetivo: "Histórico das recomendações calculadas e do que o gestor decidiu sobre cada uma.",
    itens: [
      "Cada decisão guarda quem decidiu, a quantidade e o motivo.",
      "Decisões aceitas ou ajustadas podem virar compra.",
      "Recomendações vencem: depois da validade é preciso gerar outra.",
    ],
  },
  "/app/estoque/compras": {
    titulo: "Compras",
    objetivo: "Acompanha os pedidos aos fornecedores e registra o recebimento.",
    itens: [
      "Receber dá entrada no estoque; pode ser total ou parcial (qualquer perfil).",
      "Compra parcial continua aberta com o que falta chegar.",
      "Criar e cancelar compras é da gestão. Cancelar não mexe no que já foi recebido.",
    ],
  },
  "/app/estoque/movimentacoes": {
    titulo: "Movimentações",
    objetivo: "Histórico de todas as entradas e saídas do estoque.",
    itens: [
      "Cada linha mostra a variação, o saldo depois dela e quem fez.",
      "Filtre por período, origem, produto ou busque pelo nome ou SKU.",
      "Movimentações não são apagadas: correções entram como novas linhas.",
    ],
  },
  "/app/estoque/fornecedores": {
    titulo: "Fornecedores",
    objetivo: "Cadastro de fornecedores usados nas compras e na sugestão de compra.",
    itens: ["Prazo de entrega, lote mínimo e múltiplo de compra entram no cálculo da sugestão."],
  },

  // ----------------------------------------------------------- Compartilhadas
  "/app/usuarios": {
    titulo: "Usuários",
    objetivo: "Contas de acesso da empresa e o perfil de cada uma.",
    itens: [
      "Administrador: acesso total. Gestor: operação e decisões. Operador: vendas, recebimento e consultas.",
      "Desativar um usuário bloqueia o acesso sem apagar o histórico dele.",
      "\"Ver como este usuário\" abre o sistema com o perfil dele por até 1 hora, só para consulta: nada pode ser alterado. Use \"Voltar para\" na faixa amarela para retornar à sua conta.",
    ],
  },
  "/app/configuracoes": {
    titulo: "Parâmetros do Sistema",
    objetivo: "Regras de cálculo da empresa: estoque, sugestão de compra, curva ABC e previsão.",
    itens: [
      "Cada parâmetro mostra o valor padrão; mudar afeta os próximos cálculos.",
      "As mudanças ficam registradas na auditoria.",
    ],
  },
  "/app/empresa": {
    titulo: "Empresa",
    objetivo: "Dados cadastrais da empresa da sua sessão.",
    itens: ["Os dados de uma empresa nunca aparecem para usuários de outra."],
  },
  "/app/auditoria": {
    titulo: "Auditoria",
    objetivo: "Quem fez o quê e quando: cadastros, compras, vendas, ajustes, decisões e alertas.",
    itens: [
      "Filtre por período e área, ou busque pela descrição.",
      "Os registros não podem ser alterados nem apagados.",
    ],
  },
};

export const ajudaDoCaminho = (pathname) => {
  const caminho = pathname.replace(/\/$/, "");
  // Telas de detalhe (/algo/123) usam a ajuda da lista.
  return AJUDA[caminho] ?? AJUDA[caminho.replace(/\/\d+$/, "")] ?? null;
};
