/* Linha do tempo e sorteio do que assistir. */

/* "2016 a 2019" vira [[2016, 2019]], e "2017 e 2019" vira [[2017, 2017], [2019, 2019]]. Anos seguidos viram um trecho só. */
function trechosVistos(s) {
  const lidos = [...String(s.assistido || "").matchAll(/(\d{4})(?:\s*(?:a|até|-|–)\s*(\d{4}))?/g)]
    .map((m) => [+m[1], +(m[2] || m[1])].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
  const juntos = [];
  for (const [de, ate] of lidos) {
    const ultimo = juntos[juntos.length - 1];
    if (ultimo && de <= ultimo[1] + 1) ultimo[1] = Math.max(ultimo[1], ate);
    else juntos.push([de, ate]);
  }
  return juntos;
}

/* Linha do tempo: cada caixa ocupa os anos em que eu assisti, empilhada de baixo para cima. */
function paginaAnos(raiz) {
  /* foraDaLinha: séries que eu escolhi não mostrar aqui, pelo formulário. */
  const mostradas = Estante.series.filter((s) => !s.foraDaLinha);
  const trechos = mostradas.flatMap((s) => trechosVistos(s).map(([de, ate]) => ({ s, de, ate })));
  const vistos = Estante.series.reduce((a, s) => a + episodiosVistos(s), 0);
  if (!trechos.length) { raiz.innerHTML = '<div class="pagina"><h1>Linha do tempo</h1><p class="vazio">Nenhuma série com o ano anotado ainda.</p></div>'; return; }
  const primeiro = Math.min(...trechos.map((t) => t.de)), ultimo = Math.max(...trechos.map((t) => t.ate));
  const anos = Array.from({ length: ultimo - primeiro + 1 }, (_, i) => primeiro + i);
  const ordem = [...Estante.series].sort(ORDENS.genero[1]);
  /* As mais compridas vão embaixo, e cada uma cai na primeira fileira livre. */
  trechos.sort((a, b) => (b.ate - b.de) - (a.ate - a.de) || ordem.indexOf(a.s) - ordem.indexOf(b.s));
  const fileiras = [];
  for (const t of trechos) {
    let f = 0;
    while (fileiras[f] && fileiras[f].some((x) => x.de <= t.ate && x.ate >= t.de)) f++;
    (fileiras[f] = fileiras[f] || []).push(t);
    t.fileira = f;
  }
  const quantas = (ano) => new Set(trechos.filter((t) => t.de <= ano && t.ate >= ano).map((t) => t.s.id)).size;
  const maior = anos.reduce((a, b) => (quantas(b) > quantas(a) ? b : a));
  const colunas = `grid-template-columns:repeat(${anos.length},minmax(0,1fr))`;
  const caixas = [...trechos].sort((a, b) => a.de - b.de).map(({ s, de, ate, fileira }) => {
    const [f, c] = coresDe(s), largura = (ate - de + 1) * 118 - 18;
    return `<a href="#/serie/${s.id}" data-id="${s.id}" aria-label="${esc(s.nome)}, ${de === ate ? de : de + " a " + ate}" style="grid-column:${de - primeiro + 1}/${ate - primeiro + 2};grid-row:${fileiras.length - fileira};background:${f};color:${c};font-stretch:${Math.round(limitar(50, 100 * largura / (9.6 * s.nome.length), 120))}%">${esc(s.nome)}</a>`;
  }).join("");
  raiz.innerHTML = `<div class="pagina pagina-anos" style="--fileiras:${fileiras.length}">
  <div class="abertura"><div><h1>Linha do tempo</h1>
  <p>Cada caixa ocupa os anos em que eu assisti a série. Quanto mais comprida, mais tempo ela me acompanhou.</p></div>
  <div class="tempo"><span><b class="numero">${maior}</b>meu ano com mais séries</span><span><b class="numero">${quantas(maior)}</b>séries nesse ano</span></div></div>
  <div class="pilhas anos" tabindex="0" role="region" aria-label="Séries por ano"><div>
    <div class="colunas" style="${colunas};grid-template-rows:repeat(${fileiras.length},var(--linha))">${caixas}</div>
    <div class="regua colunas" style="${colunas}">${anos.map((a) => `<div><span class="numero">${a}</span><small>${plural(quantas(a), "série", "séries")}</small></div>`).join("")}</div>
  </div></div>
  <section class="secao"><h2>Já assisti ${vistos.toLocaleString("pt-BR")} episódios</h2><p style="margin:12px 0 0;font-size:18px;max-width:60ch">Assistindo 1 por dia, que é o meu normal, isso dá ${(vistos / 365).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} anos de série.</p></section>
  </div>`;
  caberNaCaixa(raiz.querySelectorAll(".anos .colunas a"));
}

/* Sorteio: uma caixa das que eu quero ver sai da prateleira. */
const Sorteio = {
  soMeus: true, ultimo: null, vez: 0,

  abrir() {
    let d = document.getElementById("sorteio");
    if (!d) {
      d = document.createElement("dialog");
      d.id = "sorteio"; d.className = "sorteio"; d.setAttribute("aria-labelledby", "sorteio-titulo");
      d.innerHTML = `<div class="sorteio-topo"><h2 id="sorteio-titulo">O que assistir agora?</h2><button type="button" class="texto" data-fechar>Fechar</button></div>
      <label class="so-meus"><input type="checkbox"${this.soMeus ? " checked" : ""}> Só as que têm nos meus streamings</label>
      <div class="prateleira"><section class="trecho"><div></div><p>&nbsp;</p></section></div>
      <div class="sorteado" aria-live="polite"></div>`;
      document.body.append(d);
      d.addEventListener("click", (e) => {
        if (e.target === d || e.target.closest("[data-fechar]") || e.target.closest("a")) d.close();
        else if (e.target.closest("[data-outra]")) this.sortear(d);
      });
      d.querySelector("input").addEventListener("change", (e) => { this.soMeus = e.target.checked; this.sortear(d); });
      d.addEventListener("close", () => { this.vez++; });
      addEventListener("hashchange", () => { if (d.open) d.close(); });
    }
    d.showModal();
    this.sortear(d);
  },

  async sortear(d) {
    const vez = ++this.vez, espera = (t) => new Promise((r) => setTimeout(r, t));
    const fila = d.querySelector(".trecho > div"), saida = d.querySelector(".sorteado");
    let opcoes = Estante.series.filter((s) => s.status === "quero" && (!this.soMeus || (s.plataformas || []).length));
    saida.innerHTML = "";
    if (!opcoes.length) { fila.innerHTML = ""; saida.innerHTML = "<p>Nenhuma série para sortear. Desmarque a opção dos streamings ou coloque mais séries em Quero ver.</p>"; return; }
    const possiveis = opcoes.length > 1 ? opcoes.filter((s) => s.id !== this.ultimo) : opcoes;
    const escolhida = possiveis[Math.floor(Math.random() * possiveis.length)];
    this.ultimo = escolhida.id;
    /* Mostra quantas couberem, sempre com a escolhida no meio delas. */
    const espaco = d.querySelector(".prateleira").clientWidth - 40;
    const zoom = limitar(0.75, espaco / opcoes.reduce((t, s) => t + medidas(s).largura + 5, 0), 0.9);
    opcoes = opcoes.map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    let usado = medidas(escolhida, zoom).largura + 4;
    const cabem = new Set([escolhida]);
    for (const s of opcoes) { const l = medidas(s, zoom).largura + 4; if (!cabem.has(s) && usado + l <= espaco) { cabem.add(s); usado += l; } }
    const lista = opcoes.filter((s) => cabem.has(s));
    fila.innerHTML = lista.map((s) => lombada(s, { zoom, link: false })).join("");
    ajustarLombadas(fila);
    const caixas = [...fila.children], fim = lista.indexOf(escolhida);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && lista.length > 1) {
      const passos = 18;
      for (let i = passos; i > 0; i--) {
        const c = caixas[(((fim - i * 5) % lista.length) + lista.length) % lista.length];
        c.classList.add("vez");
        await espera(45 + 190 * ((passos - i) / passos) ** 3);
        c.classList.remove("vez");
        if (vez !== this.vez) return;
      }
    }
    const [fundo, letra] = coresDe(escolhida), img = imagemDe(escolhida), n = quantasTemporadas(escolhida);
    caixas[fim].style.background = fundo; caixas[fim].style.color = letra;
    caixas[fim].classList.add("saiu");
    await espera(260);
    if (vez !== this.vez) return;
    saida.innerHTML = `${img ? `<img src="${esc(img)}" alt="">` : ""}<div><h3>${esc(escolhida.nome)}</h3>
      <p><strong>${esc([juntar(escolhida.generos || []), n ? plural(n, "temporada", "temporadas") : "", ondeTem(escolhida)].filter(Boolean).join(". "))}</strong></p>
      ${escolhida.sinopse ? `<p>${esc(escolhida.sinopse)}</p>` : ""}
      <div class="acoes"><a class="botao" href="#/serie/${escolhida.id}">Abrir a caixa</a><button type="button" class="botao vazado" data-outra>Sortear outra</button></div></div>`;
  }
};
