/* Lê dados/series.js, guarda as mudanças feitas no navegador e gera o arquivo atualizado. */
const CHAVE = "minha-estante";

/* A cor de cada caixa vem do primeiro gênero da série: [fundo, texto]. */
const GENEROS = {
  "Crime": ["#F2B632", "#14213D"],
  "Comédia": ["#F58FB4", "#14213D"],
  "Herói": ["#2363B0", "#FFFFFF"],
  "Romance": ["#C2267E", "#FFFFFF"],
  "Suspense": ["#2B2F77", "#FFFFFF"],
  "Terror": ["#0E0E10", "#FFFFFF"],
  "Mistério": ["#7A1F45", "#FFFFFF"],
  "Animação": ["#12776C", "#FFFFFF"],
  "Zumbi": ["#5E6B22", "#FFFFFF"],
  "História": ["#8A5230", "#FFFFFF"],
  "Teen": ["#F28A3B", "#14213D"],
  "Drama": ["#55565E", "#FFFFFF"],
  "Ficção Científica": ["#6C49B8", "#FFFFFF"],
  "Fantasia": ["#9FB0BF", "#14213D"],
  "Ação": ["#CF3A29", "#FFFFFF"]
};
const RENOMEADOS = { "Fantasia Medieval": "Fantasia" };

const STATUS = {
  assistida: "Assistidas",
  assistindo: "Assistindo",
  larguei: "Larguei",
  pausa: "Em pausa",
  quero: "Quero ver"
};

/* Só o que mudou fica no navegador: { id: série } ou { id: null } quando ela saiu da estante.
   Assim, uma mudança feita aqui nunca apaga outra feita em outro aparelho. */
const Estante = {
  series: [],
  mudancas: {},
  salvo: null,
  get alterada() { return Object.keys(this.mudancas).length > 0; },

  carregar() {
    const arquivo = window.ESTANTE || { atualizado: "", series: [] };
    let rascunho = null;
    try { rascunho = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) {}
    /* O site já está com o arquivo que saiu deste navegador: o rascunho não serve mais. */
    if (rascunho && (!rascunho.mudancas || (rascunho.salvo && rascunho.salvo <= arquivo.atualizado))) {
      this.esquecer();
      rascunho = null;
    }
    this.mudancas = rascunho ? rascunho.mudancas : {};
    this.salvo = rascunho ? rascunho.salvo : null;
    this.series = this.aplicar(arquivo.series);
  },

  /* Coloca as mudanças deste navegador em cima de uma lista de séries. */
  aplicar(lista) {
    const nova = structuredClone(lista).filter((s) => this.mudancas[s.id] !== null).map((s) => {
      const m = this.mudancas[s.id];
      return m ? structuredClone(m) : s;
    });
    Object.entries(this.mudancas).forEach(([id, s]) => { if (s && !nova.some((x) => x.id === id)) nova.push(structuredClone(s)); });
    /* Gênero que mudou de nome: conserta o que foi salvo com o nome antigo. */
    nova.forEach((s) => { if (s.generos) s.generos = [...new Set(s.generos.map((g) => RENOMEADOS[g] || g))]; });
    return nova;
  },

  guardar() {
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ salvo: this.salvo, mudancas: this.mudancas }));
      return true;
    } catch (e) { return false; }
  },

  esquecer() { try { localStorage.removeItem(CHAVE); } catch (e) {} },

  achar(id) { return this.series.find((s) => s.id === id); },

  /* outras: séries que mudaram junto, como as que desceram no Top 10 */
  colocar(serie, outras = []) {
    const i = this.series.findIndex((s) => s.id === serie.id);
    if (i >= 0) this.series[i] = serie; else this.series.push(serie);
    [serie, ...outras].forEach((s) => { this.mudancas[s.id] = s; });
    this.salvo = null;
    return this.guardar();
  },

  tirar(id) {
    this.series = this.series.filter((s) => s.id !== id);
    this.mudancas[id] = null;
    this.salvo = null;
    this.guardar();
  },

  /* Monta o conteúdo de dados/series.js e separa as imagens novas. */
  gerar(lista = this.series) {
    const imagens = [];
    const series = lista.map((s) => {
      const copia = { ...s };
      if (copia.capa && copia.capa.startsWith("data:")) {
        const nome = s.id + "-" + tamanhoCurto(copia.capa) + ".jpg";
        imagens.push({ nome, dados: copia.capa });
        copia.capa = "capas/" + nome;
      }
      return copia;
    });
    const atualizado = new Date().toISOString();
    const linhas = series.map((s) => "    " + JSON.stringify(s)).join(",\n");
    const texto = 'window.ESTANTE = {\n  "atualizado": "' + atualizado + '",\n  "series": [\n' + linhas + "\n  ]\n};\n";
    return { texto, imagens, atualizado };
  },

  marcarSalvo(quando) { this.salvo = quando; this.guardar(); }
};

function tamanhoCurto(t) {
  let h = 0;
  for (let i = 0; i < t.length; i += 7) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

function paraBlob(dataUrl) {
  const [cabeca, corpo] = dataUrl.split(",");
  const bytes = Uint8Array.from(atob(corpo), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: cabeca.slice(5, cabeca.indexOf(";")) });
}

/* No Chrome e no Edge grava direto na pasta do projeto. Nos outros, baixa os arquivos. */
async function salvarNoProjeto() {
  const { texto, imagens, atualizado } = Estante.gerar();
  if (window.showDirectoryPicker) {
    let pasta;
    try { pasta = await showDirectoryPicker({ id: "minha-estante", mode: "readwrite" }); }
    catch (e) { if (e.name === "AbortError") return { cancelado: true }; }
    if (pasta) {
      let dados;
      try {
        dados = await pasta.getDirectoryHandle("dados");
        await dados.getFileHandle("series.js");
      } catch (e) { return { erro: "Essa não é a pasta do site. Escolha a pasta que tem o index.html e a pasta dados dentro." }; }
      try {
        const capas = await pasta.getDirectoryHandle("capas", { create: true });
        for (const im of imagens) await gravar(capas, im.nome, paraBlob(im.dados));
        await gravar(dados, "series.js", texto);
      } catch (e) { return { erro: "O navegador não conseguiu gravar na pasta. Veja se você deu permissão para editar os arquivos e tente de novo." }; }
      Estante.marcarSalvo(atualizado);
      return { gravou: true };
    }
  }
  for (const im of imagens) baixar(im.nome, paraBlob(im.dados));
  baixar("series.js", new Blob([texto], { type: "text/javascript" }));
  Estante.marcarSalvo(atualizado);
  return { baixou: true, imagens: imagens.map((i) => i.nome) };
}

async function gravar(pasta, nome, conteudo) {
  const arquivo = await pasta.getFileHandle(nome, { create: true });
  const saida = await arquivo.createWritable();
  await saida.write(conteudo);
  await saida.close();
}

function baixar(nome, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/* Contas usadas em mais de uma página */
const temLista = (s) => Array.isArray(s.temporadas);
const quantasTemporadas = (s) => (temLista(s) ? s.temporadas.length : s.temporadas || 0);
const totalEpisodios = (s) => (temLista(s) ? s.temporadas.reduce((a, b) => a + b, 0) : s.episodios || 0);
/* pulados: episódios que eu não vi no meio de uma série assistida, como [[2, 4]] para T2 E4 */
const puladosNa = (s, t) => (s.pulados || []).filter((p) => p[0] === t).length;
/* vi: quantos episódios eu vi em cada temporada. Só existe quando não dá para deduzir do resto,
   como em uma temporada do meio que ficou pela metade. */
function vistosPorTemporada(s) {
  if (!temLista(s)) return [];
  const cabem = s.temporadas.map((q, i) => Math.max(0, q - puladosNa(s, i + 1)));
  if (s.vi && s.vi.length === cabem.length) return s.vi.map((v, i) => Math.min(v, cabem[i]));
  if (s.status === "assistida") return cabem;
  let faltam = s.vistos || 0;
  return cabem.map((c) => { const v = Math.min(c, faltam); faltam -= v; return v; });
}
const episodiosVistos = (s) => {
  if (s.status !== "assistida") return s.vistos || 0;
  return temLista(s) ? vistosPorTemporada(s).reduce((a, b) => a + b, 0) : totalEpisodios(s) - (s.pulados || []).length;
};
const generoPrincipal = (s) => (s.generos && s.generos[0]) || "";
const coresDe = (s) => GENEROS[generoPrincipal(s)] || ["#4D6078", "#FFFFFF"];
const imagemDe = (s) => s.capa || s.poster || "";
/* Tempo que eu passei vendo cada série, em minutos. Sem a duração anotada, conta 45 por episódio. */
const tempoVisto = (s) => episodiosVistos(s) * (s.minutos || 45);
const decimal = (n) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1 });
const SEM_STREAMING = "Fora dos meus streamings";
const ondeTem = (s) => (s.plataformas && s.plataformas.length ? juntar(s.plataformas) : SEM_STREAMING);
/* A linha que aparece embaixo do nome na prévia e nas capas. */
const resumo = (s) => [
  quantasTemporadas(s) ? plural(quantasTemporadas(s), "temporada", "temporadas") : "",
  totalEpisodios(s) ? plural(totalEpisodios(s), "episódio", "episódios") : ""
].filter(Boolean).join(", ");
const plural = (n, um, varios) => n.toLocaleString("pt-BR") + " " + (n === 1 ? um : varios);
const semAcento = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const apelido = (t) => semAcento(t).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const juntar = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1]);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function anos(s) {
  if (!s.inicio) return "";
  if (!s.fim) return "Desde " + s.inicio;
  return s.fim === s.inicio ? String(s.inicio) : s.inicio + " a " + s.fim;
}

function ondeParei(s, curto) {
  if (!s.parou || !s.parou[0]) return "";
  const [t, e] = s.parou;
  if (curto) return "T" + t + (e ? " E" + e : "");
  return "temporada " + t + (e ? ", episódio " + e : "");
}

function situacao(s) {
  const p = ondeParei(s);
  switch (s.status) {
    case "larguei": return p ? "Larguei na " + p : "Larguei";
    case "pausa": return p ? "Em pausa na " + p : "Em pausa";
    case "assistindo": return p ? "Assistindo, estou na " + p : "Assistindo";
    case "quero": return p ? "Quero ver, comecei e parei na " + p : "Quero ver";
    default: {
      const faltou = totalEpisodios(s) - episodiosVistos(s);
      return faltou > 0 ? "Assistida, menos " + plural(faltou, "episódio", "episódios") : "Assistida";
    }
  }
}
