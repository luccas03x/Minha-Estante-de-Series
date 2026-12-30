/* Páginas: estante, série, top 10 e notas. */
const filtro = { busca: "", genero: "", plataforma: "", ordem: "genero", modo: "caixas" };
const ORDEM_GENEROS = Object.keys(GENEROS);
const celular = () => window.innerWidth < 760;

const ORDENS = {
  genero: ["Por gênero", (a, b) => posGenero(a) - posGenero(b) || (b.nota || 0) - (a.nota || 0) || totalEpisodios(b) - totalEpisodios(a)],
  nota: ["Maior nota", (a, b) => (b.nota || 0) - (a.nota || 0) || posGenero(a) - posGenero(b)],
  episodios: ["Mais episódios", (a, b) => totalEpisodios(b) - totalEpisodios(a)],
  recentes: ["Mais recentes", (a, b) => (b.inicio || 0) - (a.inicio || 0)],
  nome: ["De A a Z", (a, b) => a.nome.localeCompare(b.nome, "pt-BR")]
};
function posGenero(s) { const i = ORDEM_GENEROS.indexOf(generoPrincipal(s)); return i < 0 ? 99 : i; }

function passa(s) {
  if (filtro.genero && !(s.generos || []).includes(filtro.genero)) return false;
  const onde = s.plataformas && s.plataformas.length ? s.plataformas : [SEM_STREAMING];
  if (filtro.plataforma && !onde.includes(filtro.plataforma)) return false;
  if (filtro.busca) {
    const alvo = semAcento([s.nome, s.personagem, ...(s.generos || [])].join(" "));
    if (!alvo.includes(semAcento(filtro.busca))) return false;
  }
  return true;
}

/* Tempo que eu já passei vendo séries, somando todas */
const dois = (n) => String(n).padStart(2, "0");
function tempoTotal() {
  const tempo = Estante.series.reduce((a, s) => a + tempoVisto(s), 0);
  const dias = Math.floor(tempo / 1440), horas = Math.floor(tempo / 60) % 24, minutos = tempo % 60;
  if (!tempo) return "";
  return `<div class="tempo" role="img" aria-label="Já passei ${plural(dias, "dia", "dias")}, ${plural(horas, "hora", "horas")} e ${plural(minutos, "minuto", "minutos")} vendo séries, sem contar as que eu revi">
    <svg width="50" height="50" viewBox="0 0 58 58" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="29" cy="29" r="25"/><path d="M29 14v16l10 6"/></svg>
    <span><b class="numero">${dias}</b>${dias === 1 ? "dia" : "dias"}</span><span><b class="numero">${dois(horas)}:${dois(minutos)}</b>horas vendo séries</span></div>`;
}

/* Os números sobem de zero até o total quando o site é aberto.
   A página é redesenhada quando a fonte carrega, então a contagem guarda o início e continua de onde estava. */
let inicioContagem = null;
function contarTempo(raiz) {
  const [dias, horas] = raiz.querySelectorAll(".tempo b");
  if (!dias || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const duracao = 3500;
  if (inicioContagem === null) inicioContagem = performance.now();
  const inicio = inicioContagem;
  if (performance.now() - inicio >= duracao) return;
  const total = Estante.series.reduce((a, s) => a + tempoVisto(s), 0);
  /* Guarda o lugar do número final, para nada andar enquanto conta. */
  const largura = [dias.offsetWidth, horas.offsetWidth];
  [dias, horas].forEach((b, i) => { b.style.minWidth = largura[i] + "px"; });
  const passo = (agora) => {
    if (!dias.isConnected) return;
    const p = Math.min(1, Math.max(0, agora - inicio) / duracao), t = Math.round(total * (1 - (1 - p) ** 3));
    dias.textContent = Math.floor(t / 1440);
    horas.textContent = dois(Math.floor(t / 60) % 24) + ":" + dois(t % 60);
    if (p < 1) requestAnimationFrame(passo);
  };
  passo(performance.now());
}

function paginaEstante(raiz) {
  const usados = ORDEM_GENEROS.filter((g) => Estante.series.some((s) => (s.generos || []).includes(g)));
  const plataformas = [...new Set(Estante.series.flatMap((s) => s.plataformas || []))].sort();
  if (Estante.series.some((s) => !(s.plataformas || []).length)) plataformas.push(SEM_STREAMING);
  raiz.innerHTML = `<div class="pagina">
  <div class="abertura"><div><h1>Minha Estante<br>de Séries</h1>
  <p>${celular()
    ? "Cada caixa é uma série. A cor é o gênero principal, a grossura é a quantidade de episódios e o comprimento é a minha nota."
    : "Cada caixa é uma série. A cor é o gênero principal, a largura é a quantidade de episódios e a altura é a minha nota."}</p></div>${tempoTotal()}</div>
  <div class="controles">
    <label class="busca"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M12 12l4.5 4.5"/></svg><input id="busca" type="search" aria-label="Procurar por série ou personagem" placeholder="Série ou personagem" value="${esc(filtro.busca)}"></label>
    <select class="escolha" id="plataforma" aria-label="Plataforma"><option value="">Todas as plataformas</option>${plataformas.map((p) => `<option${p === filtro.plataforma ? " selected" : ""}>${esc(p)}</option>`).join("")}</select>
    <select class="escolha" id="ordem" aria-label="Ordem">${Object.entries(ORDENS).map(([k, [n]]) => `<option value="${k}"${k === filtro.ordem ? " selected" : ""}>${n}</option>`).join("")}</select>
    ${Estante.series.some((s) => s.status === "quero") ? '<button type="button" class="botao" id="sortear">O que assistir agora?</button>' : ""}
    <div class="modos" role="group" aria-label="Como mostrar"><button type="button" data-modo="caixas" aria-pressed="${filtro.modo === "caixas"}">Caixas</button><button type="button" data-modo="capas" aria-pressed="${filtro.modo === "capas"}">Capas</button></div>
  </div>
  <div class="generos" role="group" aria-label="Filtrar por gênero">${usados.map((g) => `<button type="button" data-genero="${esc(g)}" aria-pressed="${filtro.genero === g}"><i style="background:${GENEROS[g][0]}"></i>${esc(g)}</button>`).join("")}</div>
  <div id="lista" aria-live="polite"></div></div>`;

  contarTempo(raiz);
  const sortear = raiz.querySelector("#sortear");
  if (sortear) sortear.addEventListener("click", () => Sorteio.abrir());
  const lista = raiz.querySelector("#lista");
  const redesenhar = () => desenharLista(lista);
  raiz.querySelector("#busca").addEventListener("input", (e) => { filtro.busca = e.target.value.trim(); redesenhar(); });
  raiz.querySelector("#plataforma").addEventListener("change", (e) => { filtro.plataforma = e.target.value; redesenhar(); });
  raiz.querySelector("#ordem").addEventListener("change", (e) => { filtro.ordem = e.target.value; redesenhar(); });
  raiz.querySelectorAll("[data-modo]").forEach((b) => b.addEventListener("click", () => {
    filtro.modo = b.dataset.modo;
    raiz.querySelectorAll("[data-modo]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    redesenhar();
  }));
  raiz.querySelectorAll("[data-genero]").forEach((b) => b.addEventListener("click", () => {
    filtro.genero = filtro.genero === b.dataset.genero ? "" : b.dataset.genero;
    raiz.querySelectorAll("[data-genero]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.genero === filtro.genero));
    redesenhar();
  }));
  redesenhar();
  return redesenhar;
}

function desenharLista(lista) {
  const ordenadas = [...Estante.series].sort(ORDENS[filtro.ordem][1]);
  const filtrando = !!(filtro.busca || filtro.genero || filtro.plataforma);
  const grupos = Object.entries(STATUS).map(([k, nome]) => {
    const series = ordenadas.filter((s) => s.status === k);
    const achadas = series.filter(passa);
    return {
      chave: k, series, achadas,
      rotulo: nome + ", " + (filtrando ? achadas.length + " de " : "") + plural(series.length, "série", "séries")
    };
  }).filter((g) => g.series.length);

  if (!grupos.some((g) => g.achadas.length)) {
    lista.innerHTML = `<p class="vazio">${filtrando ? 'Nenhuma série com esses filtros. <button type="button" class="texto" id="limpar">Limpar filtros</button>' : 'A estante está vazia. <a href="#/colocar" style="text-decoration:underline">Coloque a primeira série</a>.'}</p>`;
    const b = lista.querySelector("#limpar");
    if (b) b.addEventListener("click", () => { Object.assign(filtro, { busca: "", genero: "", plataforma: "" }); Site.abrir(); });
    return;
  }

  if (filtro.modo === "capas") {
    lista.innerHTML = grupos.filter((g) => g.achadas.length).map((g) => `<section class="grupo"><h2>${g.rotulo}</h2><ul class="capas">${g.achadas.map(cartaoCapa).join("")}</ul></section>`).join("");
    return;
  }
  if (celular()) {
    const w = lista.clientWidth;
    lista.innerHTML = grupos.filter((g) => g.achadas.length).map((g) => `<section class="grupo"><h2 style="margin-bottom:14px">${g.rotulo}</h2><div class="pilha">${g.achadas.map((s) => deitada(s, w)).join("")}</div></section>`).join("");
    return;
  }
  const espaco = lista.clientWidth - 42, aperto = apertoPara(grupos, espaco);
  lista.innerHTML = prateleiras(grupos, espaco, aperto).map((linha) => `<div class="prateleira">${linha.map((t) => `<section class="trecho"><div>${t.series.map((s) => lombada(s, { aperto, apagada: filtrando && !passa(s) })).join("")}</div><p>${t.primeiro ? t.rotulo : "&nbsp;"}</p></section>`).join("")}</div>`).join("");
  ajustarLombadas(lista);
}

function cartaoCapa(s) {
  const [fundo, texto] = coresDe(s);
  const img = imagemDe(s);
  return `<li><a class="capa" href="#/serie/${s.id}" data-id="${s.id}"><span class="lado" style="background:${fundo};color:${texto}">${s.nota || ""}</span><span class="foto">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<span class="sem-capa" style="background:${fundo};color:${texto}">${esc(s.nome)}</span>`}</span><span class="leg"><strong>${esc(s.nome)}</strong>${esc(resumo(s))}</span></a></li>`;
}

/* Ícones do rodapé da caixa */
const icone = (d) => `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONES = { antes: icone("M11.5 3.5L6 9l5.5 5.5"), depois: icone("M6.5 3.5L12 9l-5.5 5.5"), lapis: icone("M2.5 15.5l.8-3.6L12 3.2a1.9 1.9 0 0 1 2.8 2.8L6.1 14.7zM10.4 4.8l2.8 2.8") };

/* Caixa aberta */
function paginaSerie(raiz, id) {
  const s = Estante.achar(id);
  if (!s) {
    raiz.innerHTML = `<div class="pagina"><h1>Essa série não está na estante</h1><p style="margin-top:24px"><a class="botao" href="#/">Voltar para a estante</a></p></div>`;
    return;
  }
  const [fundo, texto] = coresDe(s);
  document.body.style.setProperty("--fundo", fundo);
  document.body.style.setProperty("--cor", texto);
  const img = imagemDe(s);
  const ficha = [
    ["Minha nota", s.nota ? s.nota + " de 10" : ""],
    ["Nota no IMDb", s.imdb ? decimal(s.imdb) : ""],
    ["Quando eu vi", s.assistido],
    ["Revi", s.revi ? plural(s.revi, "vez", "vezes") : ""],
    ["Personagem favorito", s.personagem],
    ["Gênero", juntar(s.generos || [])],
    ["Exibição", anos(s)],
    ["Onde tem hoje", ondeTem(s)]
  ].filter((f) => f[1]);
  const irmas = [...Estante.series].sort(ORDENS.genero[1]).filter((x) => x.status === s.status);
  const i = irmas.indexOf(s), antes = irmas[i - 1], depois = irmas[i + 1];

  document.body.classList.toggle("com-faixa", !!img);
  raiz.innerHTML = `<article class="serie">
  ${img ? `<div class="faixa"><img src="${esc(img)}" alt="Capa de ${esc(s.nome)}" style="object-position:50% ${s.foco ?? 20}%"></div>` : ""}
  <div class="miolo">
  <div class="placa"><h1>${esc(s.nome).replace(/\S*-\S*/g, (p) => `<span style="white-space:nowrap">${p}</span>`)}</h1></div>
  <p class="situacao">${esc(situacao(s))}${s.top10 ? `. ${s.top10}º no meu Top 10` : ""}</p>
  <div class="colunas-serie">
    <div class="textos">
      ${s.sinopse ? `<section><h2>Sinopse</h2><p>${esc(s.sinopse)}</p></section>` : ""}
      ${s.texto ? `<section><h2>O que eu achei</h2><p>${esc(s.texto)}</p></section>` : ""}
    </div>
    <dl class="ficha">${ficha.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  </div>
  ${discos(s)}
  <div class="rodape-caixa">
    ${antes ? `<a href="#/serie/${antes.id}" aria-label="Anterior: ${esc(antes.nome)}">${ICONES.antes}<span>${esc(antes.nome)}</span></a>` : ""}
    <a class="editar" href="#/colocar/${s.id}">${ICONES.lapis}<span>Editar esta caixa</span></a>
    ${depois ? `<a class="proxima" href="#/serie/${depois.id}" aria-label="Próxima: ${esc(depois.nome)}"><span>${esc(depois.nome)}</span>${ICONES.depois}</a>` : ""}
  </div>
  </div></article>`;
  ajustarTitulo(raiz.querySelector("h1"));
}

/* No computador o nome fica em uma linha só; no celular, pode quebrar em até três. */
function ajustarTitulo(h) {
  let t = celular() ? 60 : 112;
  const minimo = celular() ? 28 : 52;
  h.style.whiteSpace = celular() ? "" : "nowrap";
  h.style.fontSize = t + "px";
  const espaco = h.closest(".miolo").clientWidth - parseFloat(getComputedStyle(h.closest(".miolo")).paddingLeft) * 2 - parseFloat(getComputedStyle(h.closest(".placa")).paddingRight);
  while (t > minimo && (h.scrollWidth > espaco || h.offsetHeight > t * 0.9 * 3.2)) { t -= 2; h.style.fontSize = t + "px"; }
  h.style.whiteSpace = h.scrollWidth > espaco ? "" : h.style.whiteSpace;
}

function discos(s) {
  const n = quantasTemporadas(s);
  if (!n) return "";
  const total = totalEpisodios(s);
  const vistos = episodiosVistos(s), porTemporada = vistosPorTemporada(s);
  const claro = "color-mix(in srgb, var(--cor) 26%, var(--fundo))";
  let html = "";
  for (let t = 1; t <= n; t++) {
    let pintura, legenda = "";
    if (temLista(s)) {
      const q = s.temporadas[t - 1];
      const pulei = (s.pulados || []).filter((p) => p[0] === t).map((p) => p[1]);
      const passo = 360 / q, vao = q === 1 ? 0 : Math.min(2, passo * 0.18);
      const fatias = [];
      let faltam = porTemporada[t - 1];
      for (let e = 0; e < q; e++) {
        const vi = faltam > 0 && !pulei.includes(e + 1);
        if (vi) faltam--;
        const cor = vi ? "var(--cor)" : claro;
        fatias.push(`${cor} ${(e * passo).toFixed(2)}deg ${((e + 1) * passo - vao).toFixed(2)}deg`, `var(--fundo) ${((e + 1) * passo - vao).toFixed(2)}deg ${((e + 1) * passo).toFixed(2)}deg`);
      }
      pintura = `conic-gradient(${fatias.join(",")})`;
      legenda = `<strong>${plural(q, "episódio", "episódios")}</strong>${pulei.length ? "<br>Não vi " + juntar(pulei.map((e) => "o " + e)) : ""}`;
    } else {
      const vista = s.status === "assistida" || (s.parou && t < s.parou[0]);
      pintura = vista ? "var(--cor)" : claro;
      legenda = `<strong>Temporada ${t}</strong>`;
    }
    html += `<div><div class="disco" style="background:${pintura}" role="img" aria-label="Temporada ${t}"><span aria-hidden="true">${t}</span></div><p>${legenda}</p></div>`;
  }
  let resto;
  if (vistos >= total) resto = total === 1 ? "visto" : "todos vistos";
  else if (!vistos) resto = "nenhum visto ainda";
  else resto = "vi " + vistos.toLocaleString("pt-BR");
  return `<section class="discos${n < 7 ? " poucos" : ""}${n < 5 ? " pouquissimos" : ""}" style="--n:${n < 9 ? n : Math.min(7, Math.ceil(n / 2))}"><h2>${plural(n, "temporada", "temporadas")}, ${plural(total, "episódio", "episódios")}, ${resto}</h2><div>${html}</div></section>`;
}

/* Top 10: os pôsteres em pé, os 4 primeiros em cima e os outros 6 embaixo */
function paginaTop10(raiz) {
  const top = Estante.series.filter((s) => s.top10).sort((a, b) => a.top10 - b.top10);
  const item = (s) => {
    const [f, t] = coresDe(s), img = imagemDe(s);
    const frente = s.poster
      ? `<img class="cartaz" src="${esc(s.poster)}" alt="" width="720" height="1080" style="--genero:${f}">`
      : `<span class="cartaz sem-cartaz" style="background:${f};color:${t}">${img ? `<img src="${esc(img)}" alt="">` : ""}<span class="nome">${esc(s.nome)}</span></span>`;
    return `<li><a href="#/serie/${s.id}" data-id="${s.id}" aria-label="${s.top10}º lugar, ${esc(s.nome)}">${frente}<span class="pe numero">${s.top10}</span></a></li>`;
  };
  /* Quantas séries de cada gênero, da mais comum para a menos */
  const porGenero = {};
  top.forEach((s) => { const g = (s.generos || [])[0]; if (g) porGenero[g] = (porGenero[g] || 0) + 1; });
  const legenda = top.length ? `<ul class="legenda" aria-label="Gêneros do meu Top 10">${Object.entries(porGenero).sort((a, b) => b[1] - a[1]).map(([g, n]) => `<li><i style="background:${GENEROS[g] ? GENEROS[g][0] : "var(--tinta)"}"></i>${esc(g)} <b>${n}</b></li>`).join("")}</ul>` : "";
  /* Só vale enquanto as duas primeiras séries que eu vi continuarem no topo. */
  const asPrimeiras = top.slice(0, 2).map((s) => s.id).sort().join() === "prison-break,the-walking-dead";
  raiz.innerHTML = `<div class="pagina"><div class="abertura"><div><h1>Meu Top 10</h1>
  <p>As dez séries que eu mais gostei de ver até hoje, em ordem.${asPrimeiras ? " As duas séries do topo do ranking coincidentemente são as duas primeiras séries que eu assisti, em 2016." : ""}</p></div>${legenda}</div>
  ${top.length ? `<ol class="top">${top.map(item).join("")}</ol>` : '<p class="vazio">Nenhuma série no Top 10 ainda. Dá para escolher a posição ao editar uma caixa.</p>'}</div>`;
}

/* Notas */
const media = (lista, campo) => (lista.length ? decimal(Math.round(lista.reduce((a, s) => a + s[campo], 0) / lista.length * 10) / 10) : "0");
function paginaNotas(raiz) {
  const comNota = Estante.series.filter((s) => s.nota);
  const vistos = Estante.series.reduce((a, s) => a + episodiosVistos(s), 0);
  if (!comNota.length) { raiz.innerHTML = '<div class="pagina"><h1>Minhas notas</h1><p class="vazio">Nenhuma série com nota ainda.</p></div>'; return; }
  const menor = Math.min(...comNota.map((s) => s.nota));
  const colunas = [];
  for (let n = menor; n <= 10; n++) colunas.push([n, comNota.filter((s) => s.nota === n).sort(ORDENS.genero[1]).reverse()]);
  const grade = `grid-template-columns:repeat(${colunas.length},minmax(0,1fr))`;
  const largadas = Estante.series.filter((s) => s.status === "larguei" && totalEpisodios(s)).map((s) => ({ s, p: (s.vistos || 0) / totalEpisodios(s) })).sort((a, b) => b.p - a.p);
  raiz.innerHTML = `<div class="pagina">
  <div class="abertura"><div><h1>Minhas notas</h1>
  <p>Cada caixa é uma série que eu vi, empilhada na nota que eu dei. As que eu larguei no meio e as que estão em pausa também entram.</p></div>
  <div class="tempo"><span><b class="numero">${media(comNota, "nota")}</b>minha nota média</span><span><b class="numero">${media(comNota.filter((s) => s.imdb), "imdb")}</b>média no IMDb</span></div></div>
  <div class="pilhas" tabindex="0" role="region" aria-label="Séries empilhadas por nota"><div>
    <div class="colunas" style="${grade}">${colunas.map(([n, l]) => `<div class="coluna">${l.map((s) => { const [f, t] = coresDe(s); const n = s.nome.length > 24 ? s.nome.split(":")[0] : s.nome; return `<a href="#/serie/${s.id}" data-id="${s.id}" aria-label="${esc(s.nome)}" style="background:${f};color:${t};font-stretch:${Math.round(limitar(50, 100 * 146 / (9.6 * n.length), 120))}%">${esc(n)}</a>`; }).join("")}</div>`).join("")}</div>
    <div class="regua colunas" style="${grade}">${colunas.map(([n]) => `<div class="numero">${n}</div>`).join("")}</div>
  </div></div>
  ${largadas.length ? `<section class="secao"><h2>Quanto eu vi antes de largar</h2><div class="largadas">${largadas.map(({ s, p }) => `<a href="#/serie/${s.id}" data-id="${s.id}"><span class="linha"><strong>${esc(s.nome)}</strong><span>${s.vistos || 0} de ${totalEpisodios(s)}</span></span><span class="barra"><i style="width:${(p * 100).toFixed(1)}%;background:${coresDe(s)[0]}"></i></span></a>`).join("")}</div></section>` : ""}
  <section class="secao"><h2>Já assisti ${vistos.toLocaleString("pt-BR")} episódios</h2><p style="margin:12px 0 0;font-size:18px;max-width:60ch">Assistindo 1 por dia, que é o meu normal, isso dá ${(vistos / 365).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} anos de série.</p></section>
  </div>`;
  caberNaCaixa(raiz.querySelectorAll(".coluna a"));
}

/* Aperta a letra das caixas deitadas até o nome caber. */
function caberNaCaixa(caixas) {
  caixas.forEach((a) => {
    let l = 15, e = parseFloat(a.style.fontStretch);
    while (a.scrollWidth > a.clientWidth && e > 50) { e -= 5; a.style.fontStretch = e + "%"; }
    while (a.scrollWidth > a.clientWidth && l > 10) { l -= 1; a.style.fontSize = l + "px"; }
  });
}
