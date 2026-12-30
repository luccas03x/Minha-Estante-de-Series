/* Colocar ou editar uma série, com a caixa mudando ao vivo. */
const PLATAFORMAS = ["Netflix", "Prime Video", "HBO Max", "Disney+", "Crunchyroll"];
const CANAIS = { "Netflix": "Netflix", "Prime Video": "Prime Video", "Amazon Prime Video": "Prime Video", "HBO": "HBO Max", "HBO Max": "HBO Max", "Max": "HBO Max", "Disney+": "Disney+", "Hulu": "Disney+", "FX": "Disney+", "Crunchyroll": "Crunchyroll" };
/* Canais dos Estados Unidos sem comercial. Nos outros, o TVmaze conta o intervalo: 30 minutos são 22 de série, e 60 são 44. */
const SEM_COMERCIAL = ["HBO", "Showtime", "Starz", "Cinemax", "Paramount+ with Showtime"];
function duracaoDe(x) {
  const m = Math.round(x.averageRuntime || x.runtime || 0), canal = x.network;
  const comIntervalo = canal && canal.country && canal.country.code === "US" && !SEM_COMERCIAL.includes(canal.name);
  return comIntervalo ? { 30: 22, 60: 44 }[m] || m : m;
}
const TRADUZIR = { "Action": "Ação", "Crime": "Crime", "Comedy": "Comédia", "Drama": "Drama", "Horror": "Terror", "Romance": "Romance", "Thriller": "Suspense", "Mystery": "Mistério", "Science-Fiction": "Ficção Científica", "History": "História", "Fantasy": "Fantasia", "Anime": "Animação" };

function paginaColocar(raiz, id) {
  const antiga = id ? Estante.achar(id) : null;
  if (id && !antiga) { location.hash = "#/colocar"; return; }
  const s = antiga ? structuredClone(antiga) : { id: "", nome: "", inicio: null, fim: null, generos: [], plataformas: [], status: "assistida", nota: null, temporadas: [], vistos: 0 };
  /* Linhas de temporada. q: episódios que ela tem, ou "". v: quantos eu vi, ou null para deduzir sozinho. */
  let linhas = temLista(s) ? s.temporadas.map((q) => ({ q, v: null })) : Array.from({ length: s.temporadas || 0 }, () => ({ q: "", v: null }));
  if (antiga) vistosPorTemporada(antiga).forEach((v, i) => { if (v !== deduzir()[i]) linhas[i].v = v; });

  /* Quantos eu vi em cada temporada, pelo lugar em que parei e pelos episódios que pulei. */
  function deduzir() {
    return linhas.map((l, i) => {
      const t = i + 1, q = l.q || 0;
      const ate = (e) => Math.min(q, e) - (s.pulados || []).filter((p) => p[0] === t && p[1] <= Math.min(q, e)).length;
      if (s.status === "assistida") return ate(q);
      if (!s.parou || t > s.parou[0]) return 0;
      return t < s.parou[0] ? ate(q) : ate((s.parou[1] || 1) - 1);
    });
  }
  const vistosAgora = () => {
    const d = deduzir();
    return linhas.map((l, i) => (l.v === null ? d[i] : Math.max(0, Math.min(l.v, (l.q || 0) - puladosNa(s, i + 1)))));
  };
  const plataformas = [...new Set([...PLATAFORMAS, ...Estante.series.flatMap((x) => x.plataformas || [])])];

  raiz.innerHTML = `<div class="pagina"><div class="colocar">
  <section class="vitrine" aria-label="Como vai ficar na estante">
    <h1>${antiga ? "Editar<br>a caixa" : "Colocar<br>na estante"}</h1>
    <div class="cena" id="cena"></div><div class="tabua"></div>
    <p>A caixa muda enquanto você preenche. Se a nota sobe, ela cresce.</p>
  </section>
  <form id="form" novalidate>
    <div class="campo"><label for="nome">Qual série?</label>
      <input class="grande" id="nome" autocomplete="off" value="${esc(s.nome)}">
      <div class="acoes" style="margin-top:6px"><button type="button" class="botao vazado" id="buscar">Buscar os dados</button><small>Traz anos, temporadas, episódios e capa do <a href="https://www.tvmaze.com" style="text-decoration:underline">TVmaze</a>. Se não achar, tente o nome em inglês.</small></div>
      <div class="resultados" id="resultados" aria-live="polite"></div></div>
    <fieldset><legend>Em que pé está?</legend><div class="opcoes">${[["assistida", "Assistida"], ["assistindo", "Assistindo"], ["larguei", "Larguei"], ["pausa", "Em pausa"], ["quero", "Quero ver"]].map(([k, n]) => `<label><input type="radio" name="status" value="${k}"${s.status === k ? " checked" : ""}><span>${n}</span></label>`).join("")}</div></fieldset>
    <div class="dupla" id="parou"><label class="campo">Parei na temporada<input id="pt" type="number" min="1" inputmode="numeric" value="${s.parou ? s.parou[0] || "" : ""}"></label><label class="campo">No episódio<input id="pe" type="number" min="1" inputmode="numeric" value="${s.parou ? s.parou[1] || "" : ""}"></label></div>
    <fieldset><legend>Que nota você dá?</legend><div class="degraus" id="degraus">${Array.from({ length: 10 }, (_, i) => `<button type="button" data-n="${i + 1}" aria-label="Nota ${i + 1}" style="height:${44 + i * 5}px">${i + 1}</button>`).join("")}</div></fieldset>
    <label class="campo">Sinopse<textarea id="sinopse" placeholder="Do que a série trata, sem spoiler">${esc(s.sinopse || "")}</textarea></label>
    <label class="campo">O que você achou?<textarea id="texto" placeholder="Escreva do seu jeito">${esc(s.texto || "")}</textarea></label>
    <div class="dupla">
      <label class="campo">Personagem favorito<input id="personagem" value="${esc(s.personagem || "")}"></label>
      <label class="campo">Quando você viu<input id="assistido" placeholder="Ex: 2024 a 2026" value="${esc(s.assistido || "")}"></label>
      <label class="campo">Quantas vezes reviu<input id="revi" type="number" min="0" inputmode="numeric" value="${s.revi || ""}"></label>
    </div>
    <label class="marcar"><input id="fora" type="checkbox"${s.foraDaLinha ? " checked" : ""}> Não mostrar na linha do tempo</label>
    <fieldset><legend>Onde tem hoje</legend><div class="opcoes" id="onde">${plataformas.map((p) => `<label><input type="checkbox" value="${esc(p)}"${(s.plataformas || []).includes(p) ? " checked" : ""}><span>${esc(p)}</span></label>`).join("")}</div></fieldset>
    <div class="dupla"><label class="campo">Gênero principal (cor da caixa)<select id="principal"><option value="">Escolha</option>${ORDEM_GENEROS.map((g) => `<option>${g}</option>`).join("")}</select></label></div>
    <fieldset><legend>Outros gêneros</legend><div class="opcoes" id="outros">${ORDEM_GENEROS.map((g) => `<label><input type="checkbox" value="${g}"><span>${g}</span></label>`).join("")}</div></fieldset>
    <div class="dupla">
      <label class="campo">Começou em<input id="inicio" type="number" inputmode="numeric" value="${s.inicio || ""}"></label>
      <label class="campo">Terminou em<input id="fim" type="number" inputmode="numeric" placeholder="Vazio se ainda passa" value="${s.fim || ""}"></label>
      <label class="campo">Nota no IMDb<input id="imdb" type="number" step="0.1" min="0" max="10" inputmode="decimal" value="${s.imdb || ""}"></label>
      <label class="campo">Posição no Top 10<select id="top10"><option value="">Fora do Top 10</option>${Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}"${s.top10 === i + 1 ? " selected" : ""}>${i + 1}º</option>`).join("")}</select></label>
    </div>
    <fieldset><legend>Temporadas</legend><div class="temps-titulo" id="temps-titulo" aria-hidden="true"><span></span><span>Total</span><span>Eu vi</span></div><div class="temps" id="temps"></div>
      <p class="dica" id="temps-dica" style="margin-top:8px">"Eu vi" se preenche sozinho. Mude só a temporada que você não viu inteira.</p>
      <div class="acoes" style="margin-top:10px"><button type="button" class="botao vazado" id="mais">Mais uma temporada</button><button type="button" class="texto" id="menos">Tirar a última</button></div>
      <label class="campo" style="margin-top:14px">Episódios que você pulou<input id="pulados" placeholder="Ex: T2 E4, T3 E6" value="${(s.pulados || []).map(([t, e]) => "T" + t + " E" + e).join(", ")}"><small>Só os que ficaram para trás. Deixe vazio se viu tudo.</small></label>
      <label class="campo" style="margin-top:14px;max-width:260px">Minutos por episódio<input id="minutos" type="number" min="1" inputmode="numeric" placeholder="Ex: 45" value="${s.minutos || ""}"><small>Entra na conta do tempo total, na Estante.</small></label>
      <label class="campo" id="campo-total" style="margin-top:14px;max-width:260px">Total de episódios<input id="total" type="number" min="0" inputmode="numeric" value="${temLista(s) ? "" : s.episodios || ""}"><small>Só se você não souber quantos cada temporada tem.</small></label></fieldset>
    <label class="campo">Capa<input id="capa" type="file" accept="image/*"><small>Use uma imagem deitada, de preferência com 1920 x 1080. Se for maior, ela é reduzida antes de salvar.</small></label>
    <label class="campo" id="campo-foco"><span class="com-numero">Parte da capa que aparece no topo da página <b id="foco-numero"></b></span><input id="foco" type="range" min="0" max="100" value="${s.foco ?? 20}"><span class="corte" id="corte" aria-hidden="true"><span class="corte-foto"><span class="corte-menu"><span>Estante</span><span>Top 10</span><span>Notas</span><span>Anos</span><b>Colocar na estante</b></span></span><span class="corte-nome"><span id="corte-nome"></span></span></span><small>É assim que o topo da página da série vai ficar. Em 0 aparece o topo da imagem, em 100 a base. As setas do teclado mudam de 1 em 1.</small></label>
    <p class="erro" id="erro" role="alert" hidden></p>
    <div class="acoes"><button class="botao" type="submit">${antiga ? "Guardar mudanças" : "Colocar na estante"}</button><a class="texto" style="display:inline-flex;align-items:center" href="${antiga ? "#/serie/" + antiga.id : "#/"}">Cancelar</a>${antiga ? '<button type="button" class="texto" id="tirar" style="margin-left:auto">Tirar da estante</button>' : ""}</div>
  </form></div></div>`;

  const $ = (q) => raiz.querySelector("#" + q);
  const erro = (t) => { $("erro").textContent = t; $("erro").hidden = !t; if (t) $("erro").scrollIntoView({ block: "center" }); };
  const inteiro = (q) => { const n = parseInt($(q).value, 10); return Number.isFinite(n) && n > 0 ? n : null; };

  function mostrarGeneros() {
    $("principal").value = s.generos[0] || "";
    $("outros").querySelectorAll("input").forEach((c) => { c.checked = s.generos.includes(c.value); c.disabled = c.value === s.generos[0]; c.parentElement.hidden = c.disabled; });
  }
  function mostrarTemps() {
    $("temps").innerHTML = linhas.map((l, i) => `<div><strong>T${i + 1}</strong><input type="number" min="1" inputmode="numeric" data-i="${i}" data-c="q" value="${l.q}" placeholder="Episódios" aria-label="Episódios da temporada ${i + 1}"><input type="number" min="0" inputmode="numeric" data-i="${i}" data-c="v" aria-label="Quantos eu vi da temporada ${i + 1}"></div>`).join("");
    $("temps-titulo").hidden = $("temps-dica").hidden = !linhas.length;
    $("menos").hidden = !linhas.length;
    $("campo-total").hidden = linhas.length > 0 && linhas.every((l) => l.q > 0);
  }

  /* Atualiza a coluna "Eu vi", menos o campo em que a pessoa está digitando. */
  function mostrarVistos() {
    const v = vistosAgora();
    $("temps").querySelectorAll("[data-c=v]").forEach((c) => {
      const i = +c.dataset.i;
      c.disabled = !linhas[i].q;
      if (c !== document.activeElement) c.value = linhas[i].q ? v[i] : "";
    });
  }

  /* Mudou o "Eu vi" de uma série não terminada: acerta também o lugar em que parei. */
  function acertarParada() {
    const v = vistosAgora();
    let i = v.length - 1;
    while (i >= 0 && !v[i]) i--;
    if (i < 0) { $("pt").value = $("pe").value = ""; return; }
    const t = i + 1, q = linhas[i].q, pulou = (e) => s.pulados.some((p) => p[0] === t && p[1] === e);
    let e = 1, faltam = v[i];
    while (e <= q && (faltam > 0 || pulou(e))) { if (!pulou(e)) faltam--; e++; }
    const lugar = e <= q ? [t, e] : t < linhas.length ? [t + 1, 1] : [t, q];
    const atual = s.parou || [];
    /* Quem anotou o último episódio visto, e não o próximo, continua com a anotação. */
    if (atual[0] === t && atual[1] === e - 1) return;
    $("pt").value = lugar[0]; $("pe").value = lugar[1];
  }

  function ler() {
    s.nome = $("nome").value.trim();
    s.status = raiz.querySelector("[name=status]:checked").value;
    s.texto = $("texto").value.trim();
    s.sinopse = $("sinopse").value.trim();
    s.foco = +$("foco").value;
    ["personagem", "assistido"].forEach((k) => { s[k] = $(k).value.trim(); });
    s.plataformas = [...$("onde").querySelectorAll("input:checked")].map((c) => c.value);
    s.revi = inteiro("revi"); s.inicio = inteiro("inicio"); s.fim = inteiro("fim"); s.top10 = inteiro("top10"); s.minutos = inteiro("minutos");
    s.imdb = parseFloat($("imdb").value) || null;
    if ($("fora").checked) s.foraDaLinha = true; else delete s.foraDaLinha;
    const eram = s.generos, lugar = (g) => (eram.includes(g) ? eram.indexOf(g) : 99);
    s.generos = [$("principal").value, ...[...$("outros").querySelectorAll("input:checked")].map((c) => c.value).filter((g) => g !== $("principal").value).sort((a, b) => lugar(a) - lugar(b))].filter(Boolean);
    if (linhas.length && linhas.every((l) => l.q > 0)) { s.temporadas = linhas.map((l) => l.q); delete s.episodios; }
    else { s.temporadas = linhas.length; s.episodios = inteiro("total") || linhas.reduce((a, l) => a + (l.q || 0), 0); }
    delete s.comentarios;
    s.parou = s.status !== "assistida" && inteiro("pt") ? [inteiro("pt"), inteiro("pe")].filter(Boolean) : null;
    /* Só aceita episódios que existem na lista de temporadas. */
    s.pulados = [...$("pulados").value.matchAll(/T\s*(\d+)\s*E\s*(\d+)/gi)].map((m) => [+m[1], +m[2]])
      .filter(([t, e], i, l) => temLista(s) && e > 0 && e <= (s.temporadas[t - 1] || 0) && l.findIndex((x) => x[0] === t && x[1] === e) === i)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    delete s.vi;
    if (temLista(s)) {
      const v = vistosAgora();
      s.vistos = v.reduce((a, b) => a + b, 0);
      if (JSON.stringify(vistosPorTemporada(s)) !== JSON.stringify(v)) s.vi = v;
    } else if (s.status === "assistida") s.vistos = episodiosVistos(s);
    else s.vistos = s.parou ? Math.round(totalEpisodios(s) * (s.parou[0] - 1) / Math.max(1, quantasTemporadas(s))) : 0;
  }

  function previa() {
    ler();
    $("parou").hidden = s.status === "assistida";
    mostrarVistos();
    $("degraus").querySelectorAll("button").forEach((b) => {
      const n = +b.dataset.n, liga = s.nota && n <= s.nota, c = coresDe(s);
      b.style.background = liga ? c[0] : "#fff"; b.style.color = liga ? c[1] : "#14213D";
      b.setAttribute("aria-pressed", n === s.nota);
    });
    const zoom = celular() ? 0.85 : 1.35, img = imagemDe(s), m = medidas({ ...s, nome: s.nome || "Sua série" }, zoom);
    $("cena").innerHTML = lombada({ ...s, nome: s.nome || "Sua série" }, { zoom, link: false }) + `<div class="foto" style="height:${m.altura}px">${img ? `<img src="${esc(img)}" alt="Capa escolhida">` : "<p>A capa aparece aqui</p>"}</div>`;
    ajustarLombadas($("cena"));
    $("campo-foco").hidden = !img;
    const foto = $("corte").firstElementChild, nome = $("corte-nome"), [fundo, letra] = coresDe(s);
    foto.style.backgroundImage = img ? `url("${img}")` : "";
    foto.style.backgroundPosition = "50% " + s.foco + "%";
    $("foco-numero").textContent = s.foco;
    $("corte").style.setProperty("--fundo", fundo); $("corte").style.setProperty("--cor", letra);
    nome.textContent = s.nome || "Sua série";
    let t = celular() ? 13 : 7.8;
    do { nome.style.fontSize = t + "cqw"; t -= 0.3; } while (t > 3 && nome.offsetWidth > $("corte").clientWidth * 0.92);
  }

  mostrarGeneros(); mostrarTemps(); previa();

  const outroLado = {};
  $("form").addEventListener("input", (e) => {
    const d = e.target.dataset;
    if (d.c === "v") {
      const n = parseInt(e.target.value, 10);
      linhas[d.i].v = Number.isFinite(n) ? Math.max(0, n) : null;
      if (s.status !== "assistida" && linhas[d.i].v !== null) acertarParada();
    }
    if (e.target.id === "pt" || e.target.id === "pe") {
      /* O que só repetia a parada antiga volta a ser deduzido. Um buraco que a pessoa marcou antes dela fica. */
      const d2 = deduzir(), t = inteiro("pt") || 0;
      linhas.forEach((l, i) => { if (l.v === d2[i] || i + 1 >= t) l.v = null; });
    }
    if (e.target.name === "status" && (s.status === "assistida") !== (e.target.value === "assistida")) {
      const antes = linhas.map((l) => l.v), volta = outroLado.v || [];
      linhas.forEach((l, i) => { l.v = volta[i] ?? null; });
      outroLado.v = antes;
    }
    if (d.c === "q") { linhas[d.i].q = parseInt(e.target.value, 10) || ""; $("campo-total").hidden = linhas.every((l) => l.q > 0); }
    if (e.target.id === "capa") return;
    previa();
    if (e.target.id === "principal") mostrarGeneros();
  });
  $("temps").addEventListener("focusout", () => setTimeout(() => { if ($("temps")) mostrarVistos(); }));
  $("degraus").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; s.nota = s.nota === +b.dataset.n ? null : +b.dataset.n; previa(); });
  $("mais").addEventListener("click", () => { linhas.push({ q: "", v: null }); mostrarTemps(); previa(); $("temps").lastElementChild.querySelector("input").focus(); });
  $("menos").addEventListener("click", () => { linhas.pop(); mostrarTemps(); previa(); });
  $("capa").addEventListener("change", async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { s.capa = await reduzir(f); erro(""); previa(); } catch (x) { erro("Não consegui abrir essa imagem. Tente um arquivo JPG ou PNG."); }
  });

  /* TVmaze: gratuito e sem chave. https://www.tvmaze.com/api */
  $("buscar").addEventListener("click", async () => {
    const q = $("nome").value.trim(), r = $("resultados");
    if (!q) { $("nome").focus(); r.innerHTML = '<p class="dica">Escreva o nome da série primeiro.</p>'; return; }
    r.innerHTML = '<p class="dica">Buscando...</p>';
    try {
      const resp = await fetch("https://api.tvmaze.com/search/shows?q=" + encodeURIComponent(q));
      if (!resp.ok) throw 0;
      const achados = (await resp.json()).slice(0, 5).map((x) => x.show);
      if (!achados.length) { r.innerHTML = '<p class="dica">Nada com esse nome. Tente em inglês, ou preencha à mão.</p>'; return; }
      r.innerHTML = achados.map((x) => `<button type="button" data-tv="${Number(x.id)}">${x.image ? `<img src="${esc(x.image.medium)}" alt="">` : '<span class="sem"></span>'}<span><strong>${esc(x.name)}</strong>${esc([(x.premiered || "").slice(0, 4), (x.network || x.webChannel || {}).name].filter(Boolean).join(", "))}</span></button>`).join("");
    } catch (x) { r.innerHTML = '<p class="dica">O TVmaze não respondeu. Veja sua internet e tente de novo, ou preencha à mão.</p>'; }
  });
  $("resultados").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-tv]"), r = $("resultados");
    if (!b) return;
    r.innerHTML = '<p class="dica">Trazendo os dados...</p>';
    try {
      const resp = await fetch("https://api.tvmaze.com/shows/" + b.dataset.tv + "?embed=episodes");
      if (!resp.ok) throw 0;
      const x = await resp.json(), porTemp = {};
      ((x._embedded && x._embedded.episodes) || []).forEach((ep) => { porTemp[ep.season] = (porTemp[ep.season] || 0) + 1; });
      if (!antiga) $("nome").value = x.name;
      $("inicio").value = (x.premiered || "").slice(0, 4);
      $("fim").value = (x.ended || "").slice(0, 4);
      const canal = CANAIS[(x.webChannel || x.network || {}).name];
      if (canal && !$("onde").querySelector("input:checked")) $("onde").querySelector(`[value="${canal}"]`).checked = true;
      if (!s.generos.length) {
        const g = [...new Set([...(x.type === "Animation" ? ["Animação"] : []), ...(x.genres || []).map((n) => TRADUZIR[n]).filter(Boolean)])];
        s.generos = g; mostrarGeneros();
      }
      linhas = Object.keys(porTemp).map(Number).sort((a, b) => a - b).map((k, i) => ({ q: porTemp[k], v: linhas[i] ? linhas[i].v : null }));
      s.tvmaze = x.id;
      if (!$("minutos").value) $("minutos").value = duracaoDe(x) || "";
      if (!s.capa) s.capa = await capaDeitada(x);
      if (x.image && !s.poster) s.poster = x.image.original || x.image.medium;
      mostrarTemps(); previa();
      r.innerHTML = '<p class="dica">Pronto. Confira os dados e preencha a sua parte.</p>';
    } catch (y) { r.innerHTML = '<p class="dica">Não consegui trazer os dados dessa série. Tente de novo, ou preencha à mão.</p>'; }
  });

  if (antiga) $("tirar").addEventListener("click", (e) => {
    const b = e.currentTarget;
    if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = "Tirar mesmo? Clique de novo"; return; }
    Estante.tirar(antiga.id); location.hash = "#/"; Site.avisar();
  });

  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    ler();
    if (!s.nome) { erro("Falta o nome da série."); $("nome").focus(); return; }
    if (!s.generos.length) { erro("Escolha o gênero principal. É ele que dá a cor da caixa."); $("principal").focus(); return; }
    if (s.fim && s.inicio && s.fim < s.inicio) { erro("O ano em que terminou está antes do ano em que começou."); return; }
    if (!antiga) {
      const base = apelido(s.nome) || "serie";
      if (Estante.series.some((x) => semAcento(x.nome) === semAcento(s.nome))) { erro("Essa série já está na estante. Para mudar algo, abra a caixa dela e clique em Editar esta caixa."); return; }
      s.id = base; let k = 2;
      while (Estante.achar(s.id)) s.id = base + "-" + k++;
    }
    /* Quem estava nessa posição do Top 10 desce uma. */
    const mexidas = [];
    if (s.top10 && (!antiga || antiga.top10 !== s.top10)) {
      const outras = Estante.series.filter((x) => x.top10 && x.id !== s.id).sort((a, b) => a.top10 - b.top10);
      outras.splice(s.top10 - 1, 0, s);
      outras.forEach((x, i) => {
        if (x === s) { s.top10 = i + 1; return; }
        if (x.top10 !== i + 1) mexidas.push(x);
        if (i < 10) x.top10 = i + 1; else delete x.top10;
      });
    }
    Object.keys(s).forEach((k) => { if (s[k] === "" || (s[k] === null && k !== "fim" && k !== "nota") || (k === "pulados" && !s[k].length)) delete s[k]; });
    if (!Estante.colocar(s, mexidas)) { erro("O navegador não deixou guardar. Publique agora pelo aviso no topo, antes de fechar a página."); Site.avisar(); return; }
    Site.avisar();
    location.hash = "#/serie/" + s.id;
  });
}

/* Procura no TVmaze uma imagem deitada, para combinar com as outras capas. */
async function capaDeitada(serie) {
  try {
    const r = await fetch("https://api.tvmaze.com/shows/" + serie.id + "/images");
    if (!r.ok) return "";
    const fundos = (await r.json()).filter((i) => i.type === "background" && i.resolutions && i.resolutions.original);
    if (!fundos.length) return "";
    const url = (fundos.find((i) => i.main) || fundos[0]).resolutions.original.url;
    try { const img = await fetch(url); if (img.ok) return await reduzir(await img.blob()); } catch (e) {}
    return url;
  } catch (e) { return ""; }
}

async function reduzir(arquivo) {
  const img = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1920 / img.width);
  const tela = document.createElement("canvas");
  tela.width = Math.round(img.width * escala);
  tela.height = Math.round(img.height * escala);
  const c = tela.getContext("2d");
  c.fillStyle = "#fff"; c.fillRect(0, 0, tela.width, tela.height);
  c.drawImage(img, 0, 0, tela.width, tela.height);
  return tela.toDataURL("image/jpeg", 0.82);
}
