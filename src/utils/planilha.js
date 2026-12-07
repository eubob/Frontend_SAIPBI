/**
 * Leitura de planilhas de produtos sem dependências externas.
 *
 * - CSV: separador ; , ou tab (detectado no cabeçalho), aspas e BOM.
 * - XLSX: o arquivo é um ZIP; descompactamos com DecompressionStream (nativo
 *   do navegador) e lemos a primeira aba. Fórmulas valem pelo último valor
 *   salvo; formatação é ignorada.
 *
 * Só lê. A validação de verdade é feita pela API.
 */

/** Coluna canônica → nomes aceitos no cabeçalho (comparados sem acento/caixa). */
export const COLUNAS = [
  { campo: "sku", titulo: "SKU", obrigatorio: true, aliases: ["sku", "codigo", "código", "cod"] },
  { campo: "nome", titulo: "Nome", obrigatorio: true, aliases: ["nome", "produto", "descricao", "descrição"] },
  { campo: "categoria", titulo: "Categoria", obrigatorio: true, aliases: ["categoria", "grupo"] },
  { campo: "unidade", titulo: "Unidade", aliases: ["unidade", "un", "und", "unid"] },
  { campo: "preco_venda", titulo: "Preço de venda", obrigatorio: true, aliases: ["preco de venda", "preco venda", "preco", "valor de venda"] },
  { campo: "custo", titulo: "Custo", obrigatorio: true, aliases: ["custo", "preco de custo", "custo unitario"] },
  { campo: "estoque_minimo", titulo: "Estoque mínimo", aliases: ["estoque minimo", "minimo"] },
  { campo: "estoque_maximo", titulo: "Estoque máximo", aliases: ["estoque maximo", "maximo"] },
  { campo: "estoque_seguranca", titulo: "Estoque de segurança", aliases: ["estoque de seguranca", "estoque seguranca", "seguranca"] },
  { campo: "dias_cobertura", titulo: "Dias de cobertura", aliases: ["dias de cobertura", "cobertura"] },
  { campo: "saldo_inicial", titulo: "Saldo inicial", aliases: ["saldo inicial", "saldo", "estoque atual", "quantidade"] },
];

// Marcador de ordem de bytes (Excel) e caractere de substituição do TextDecoder.
const BOM = String.fromCharCode(0xfeff);
const SUBSTITUTO = String.fromCharCode(0xfffd);

const normalizar = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[_\s]+/g, " ")
    .trim();

const PORNOME = new Map(COLUNAS.flatMap((c) => [c.titulo, c.campo, ...c.aliases].map((a) => [normalizar(a), c.campo])));

// ---------------------------------------------------------------- CSV

function parseCSV(texto) {
  const conteudo = texto.startsWith(BOM) ? texto.slice(1) : texto;
  const primeira = conteudo.split(/\r?\n/, 1)[0] || "";
  const sep = [";", "\t", ","].sort((a, b) => primeira.split(b).length - primeira.split(a).length)[0];
  const linhas = [];
  let linha = [];
  let campo = "";
  let aspas = false;
  for (let i = 0; i < conteudo.length; i++) {
    const c = conteudo[i];
    if (aspas) {
      if (c === '"' && conteudo[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) {
      linha.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && conteudo[i + 1] === "\n") i++;
      linha.push(campo);
      linhas.push(linha);
      linha = [];
      campo = "";
    } else campo += c;
  }
  if (campo !== "" || linha.length) {
    linha.push(campo);
    linhas.push(linha);
  }
  return linhas;
}

/** CSV em UTF-8; se houver caracteres inválidos, tenta Windows-1252 (Excel antigo). */
async function textoDoArquivo(arquivo) {
  const bytes = await arquivo.arrayBuffer();
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  return utf8.includes(SUBSTITUTO) ? new TextDecoder("windows-1252").decode(bytes) : utf8;
}

// ---------------------------------------------------------------- XLSX (ZIP)

async function inflar(dados) {
  const fluxo = new Blob([dados]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(fluxo).arrayBuffer());
}

/** Lê as entradas do ZIP pelo diretório central: nome → função que devolve o texto. */
function lerZip(buffer) {
  const v = new DataView(buffer);
  let fim = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--)
    if (v.getUint32(i, true) === 0x06054b50) {
      fim = i;
      break;
    }
  if (fim < 0) throw new Error("Arquivo .xlsx inválido ou corrompido.");
  const total = v.getUint16(fim + 10, true);
  let p = v.getUint32(fim + 16, true);
  const decoder = new TextDecoder("utf-8");
  const entradas = new Map();
  for (let n = 0; n < total; n++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error("Arquivo .xlsx inválido.");
    const metodo = v.getUint16(p + 10, true);
    const tamanho = v.getUint32(p + 20, true);
    const nomeLen = v.getUint16(p + 28, true);
    const extraLen = v.getUint16(p + 30, true);
    const comentarioLen = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const nome = decoder.decode(new Uint8Array(buffer, p + 46, nomeLen));
    entradas.set(nome, async () => {
      const inicio = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      const dados = new Uint8Array(buffer, inicio, tamanho);
      if (metodo === 0) return decoder.decode(dados);
      if (metodo === 8) return decoder.decode(await inflar(dados));
      throw new Error("Compressão do .xlsx não suportada.");
    });
    p += 46 + nomeLen + extraLen + comentarioLen;
  }
  return entradas;
}

const xml = (texto) => new DOMParser().parseFromString(texto, "application/xml");

function colunaIndice(ref) {
  const letras = /^[A-Z]+/.exec(ref)?.[0] || "A";
  return [...letras].reduce((t, c) => t * 26 + c.charCodeAt(0) - 64, 0) - 1;
}

async function parseXLSX(arquivo) {
  const zip = lerZip(await arquivo.arrayBuffer());
  const ler = async (nome) => (zip.has(nome) ? zip.get(nome)() : null);

  // Primeira aba do livro → caminho do XML da aba.
  let caminho = "xl/worksheets/sheet1.xml";
  const livro = await ler("xl/workbook.xml");
  const rels = await ler("xl/_rels/workbook.xml.rels");
  if (livro && rels) {
    const aba = xml(livro).getElementsByTagName("sheet")[0];
    const rid = aba?.getAttribute("r:id");
    const rel = [...xml(rels).getElementsByTagName("Relationship")].find((r) => r.getAttribute("Id") === rid);
    const alvo = rel?.getAttribute("Target");
    if (alvo) caminho = alvo.startsWith("/") ? alvo.slice(1) : `xl/${alvo}`;
  }
  const folha = await ler(caminho);
  if (!folha) throw new Error("Não encontrei a primeira aba da planilha.");

  const compart = await ler("xl/sharedStrings.xml");
  const textos = compart
    ? [...xml(compart).getElementsByTagName("si")].map((si) =>
        [...si.getElementsByTagName("t")].map((t) => t.textContent).join(""),
      )
    : [];

  const linhas = [];
  for (const row of xml(folha).getElementsByTagName("row")) {
    const indice = Number(row.getAttribute("r")) - 1;
    const valores = [];
    for (const c of row.getElementsByTagName("c")) {
      const tipo = c.getAttribute("t");
      const v = c.getElementsByTagName("v")[0]?.textContent;
      let valor = "";
      if (tipo === "s") valor = textos[Number(v)] ?? "";
      else if (tipo === "inlineStr")
        valor = [...c.getElementsByTagName("t")].map((t) => t.textContent).join("");
      else if (tipo === "str" || tipo === "b") valor = v ?? "";
      else if (v !== undefined && v !== "") valor = Number(v);
      valores[colunaIndice(c.getAttribute("r") || "")] = valor;
    }
    linhas[Number.isNaN(indice) ? linhas.length : indice] = Array.from(valores, (x) => x ?? "");
  }
  return Array.from(linhas, (l) => l ?? []);
}

// ---------------------------------------------------------------- API pública

const linhaVazia = (l) => !l || l.every((v) => String(v ?? "").trim() === "");

/**
 * Lê .csv ou .xlsx e devolve { linhas, faltando, ignoradas }.
 * `linhas` traz { linha, ...campos } com o número da linha na planilha.
 */
export async function lerPlanilha(arquivo) {
  const nome = arquivo.name.toLowerCase();
  let tabela;
  if (nome.endsWith(".csv") || nome.endsWith(".txt")) tabela = parseCSV(await textoDoArquivo(arquivo));
  else if (nome.endsWith(".xlsx")) tabela = await parseXLSX(arquivo);
  else if (nome.endsWith(".xls"))
    throw new Error("Formato .xls antigo não é suportado. No Excel, salve como .xlsx ou .csv.");
  else throw new Error("Envie um arquivo .xlsx ou .csv.");

  const inicio = tabela.findIndex((l) => !linhaVazia(l));
  if (inicio < 0) throw new Error("A planilha está vazia.");
  const cabecalho = tabela[inicio].map((t) => PORNOME.get(normalizar(t)) ?? null);
  const ignoradas = tabela[inicio].filter((t, i) => String(t).trim() && !cabecalho[i]).map(String);
  const faltando = COLUNAS.filter((c) => c.campo === "sku" && !cabecalho.includes(c.campo)).map((c) => c.titulo);

  const linhas = [];
  for (let i = inicio + 1; i < tabela.length; i++) {
    if (linhaVazia(tabela[i])) continue;
    const obj = { linha: i + 1 };
    cabecalho.forEach((campo, j) => {
      if (!campo) return;
      const v = tabela[i][j];
      obj[campo] = typeof v === "string" ? v.trim() : v;
    });
    linhas.push(obj);
  }
  return { linhas, faltando, ignoradas };
}

/** Modelo em CSV (separador ;) que o Excel abre direto, com 2 exemplos. */
export function baixarModelo() {
  const cabecalho = COLUNAS.map((c) => c.titulo);
  const exemplos = [
    ["AGUA-500", "Água Mineral 500ml", "Bebidas", "un", "2,50", "1,10", "24", "240", "12", "15", "120"],
    ["BISC-INT", "Biscoito Integral 200g", "Mercearia", "un", "5,90", "3,20", "", "", "", "", "40"],
  ];
  const celula = (v) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const conteudo = [cabecalho, ...exemplos].map((l) => l.map(celula).join(";")).join("\r\n");
  const blob = new Blob([BOM, conteudo], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "modelo-importacao-produtos.csv";
  a.click();
  URL.revokeObjectURL(url);
}
