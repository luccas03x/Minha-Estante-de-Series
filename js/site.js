/* Troca de páginas, aviso de mudanças e prévia ao passar o mouse. */
const Site = {
  raiz: document.getElementById("conteudo"),
  redesenhar: null,
  posicao: 0,

  rota() {
    const [, pagina = "", id = ""] = location.hash.split("/");
    return { pagina, id };
  },

  abrir() {
    const { pagina, id } = this.rota();
    esconderPrevia();
    document.body.style.removeProperty("--fundo");
    document.body.style.removeProperty("--cor");
    document.body.classList.remove("com-faixa");
    this.redesenhar = null;
    let nome = "estante";
    if (pagina === "serie") { nome = "serie"; paginaSerie(this.raiz, id); }
    else if (pagina === "top10") { nome = "top10"; paginaTop10(this.raiz); }
    else if (pagina === "notas") { nome = "notas"; paginaNotas(this.raiz); }
    else if (pagina === "anos") { nome = "anos"; paginaAnos(this.raiz); }
    else if (pagina === "colocar") { nome = "colocar"; paginaColocar(this.raiz, id); }
    else if (pagina === "publicar") { nome = "publicar"; paginaPublicar(this.raiz); }
    else this.redesenhar = paginaEstante(this.raiz);
    document.querySelectorAll("[data-rota]").forEach((a) => { if (a.dataset.rota === nome) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--fundo").trim() || "#DDEAF4";
    scrollTo(0, nome === "estante" ? this.posicao : 0);
    this.nome = nome;
  },

  /* A caixa clicada cresce até virar a página da série. Na volta, a página encolhe até caber na caixa. */
  async trocar() {
    const { pagina, id } = this.rota(), alvo = this.clicada, veioDaSerie = this.nome === "serie" && this.aberta;
    this.clicada = null;
    const abrindo = pagina === "serie" && alvo && alvo.dataset.id === id;
    const fechando = !abrindo && veioDaSerie && ["", "top10", "notas", "anos"].includes(pagina);
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const focar = () => this.raiz.focus({ preventScroll: true });
    this.aberta = pagina === "serie" ? id : null;
    if (!document.startViewTransition || calmo || !(abrindo || fechando)) { this.abrir(); focar(); return; }

    const recorte = (el) => { const r = el.getBoundingClientRect(); return `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round 3px)`; };
    const tudo = "inset(0px 0px 0px 0px round 0px)", html = document.documentElement;
    let caixa = abrindo ? recorte(alvo) : null, destino = null;
    if (abrindo) alvo.style.viewTransitionName = "caixa";
    html.classList.add(abrindo ? "abrindo" : "fechando");
    const t = document.startViewTransition(() => {
      this.abrir();
      if (abrindo) return;
      destino = [...this.raiz.querySelectorAll(`[data-id="${CSS.escape(veioDaSerie)}"]`)].find((el) => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; });
      if (destino) { caixa = recorte(destino); destino.style.viewTransitionName = "caixa"; }
    });
    let recortando = null;
    try {
      await t.ready;
      if (caixa) recortando = html.animate({ clipPath: abrindo ? [caixa, tudo] : [tudo, caixa] }, { duration: abrindo ? 480 : 400, easing: "cubic-bezier(.65, 0, .25, 1)", fill: "both", pseudoElement: abrindo ? "::view-transition-new(root)" : "::view-transition-old(root)" });
    } catch (e) {}
    try { await t.finished; } catch (e) {}
    if (recortando) recortando.cancel();
    html.classList.remove("abrindo", "fechando");
    if (destino) destino.style.viewTransitionName = "";
    focar();
  },

  avisar(texto) {
    const a = document.getElementById("aviso");
    if (!Estante.alterada && !texto) { a.hidden = true; return; }
    const salvo = !!Estante.salvo, ligado = !!GitHub.chave();
    a.hidden = false;
    if (!texto) texto = salvo ? "Mudanças enviadas. O site leva um ou dois minutos para mostrar para todo mundo."
      : ligado ? "Você mudou a estante, mas só neste navegador."
      : "Você mudou a estante, mas só neste navegador. Dá para publicar direto daqui ou salvar na pasta do projeto.";
    const botoes = salvo ? "" : (ligado
      ? '<button type="button" class="botao" id="publicar">Publicar</button>'
      : '<a class="botao" href="#/publicar">Publicar pelo site</a><button type="button" class="texto" id="salvar">Salvar na pasta</button>')
      + '<button type="button" class="texto" id="desfazer">Descartar</button>';
    a.innerHTML = `<div><p>${esc(texto)}</p>${botoes}</div>`;
    const quando = (id, f) => { const b = a.querySelector("#" + id); if (b) b.addEventListener("click", () => f(b)); };
    quando("publicar", async (b) => {
      b.disabled = true; b.textContent = "Publicando...";
      try { await GitHub.publicar(); this.avisar(); }
      catch (e) { this.avisar(e.message); }
    });
    quando("salvar", async () => {
      const r = await salvarNoProjeto();
      if (r.cancelado) return;
      if (r.erro) this.avisar(r.erro);
      else if (r.gravou) this.avisar("Salvo na pasta do projeto. Agora é só abrir o GitHub Desktop e enviar.");
      else this.avisar("Baixei o arquivo series.js. Coloque ele na pasta dados do projeto, no lugar do antigo" + (r.imagens.length ? ", e " + juntar(r.imagens) + " na pasta capas" : "") + ". Depois envie pelo GitHub Desktop.");
    });
    quando("desfazer", (b) => {
      if (!b.dataset.certeza) { b.dataset.certeza = 1; b.textContent = "Perder o que mudou? Clique de novo"; return; }
      Estante.esquecer(); Estante.carregar(); this.avisar(); this.abrir();
    });
  }
};

/* Prévia com a capa */
const previaEl = document.getElementById("previa");
function esconderPrevia() { previaEl.hidden = true; }
function mostrarPrevia(alvo) {
  const s = Estante.achar(alvo.dataset.id);
  if (!s || alvo.classList.contains("apagada")) return;
  const img = imagemDe(s);
  previaEl.innerHTML = `${img ? `<img src="${esc(img)}" alt="">` : ""}<strong>${esc(s.nome)}</strong>${esc(resumo(s))}`;
  previaEl.hidden = false;
  const r = alvo.getBoundingClientRect(), p = previaEl.getBoundingClientRect(), folga = 14;
  let x = r.right + folga;
  if (x + p.width > innerWidth - 8) x = r.left - p.width - folga;
  const y = Math.max(8, Math.min(r.top - 10, innerHeight - p.height - 8));
  previaEl.style.left = x + scrollX + "px";
  previaEl.style.top = y + scrollY + "px";
}
const temMouse = matchMedia("(hover: hover) and (pointer: fine)");
const alvoPrevia = (e) => e.target.closest && e.target.closest(".lombada[data-id], .coluna a[data-id], .anos a[data-id], .largadas a[data-id]");
document.addEventListener("mouseover", (e) => { if (!temMouse.matches) return; const a = alvoPrevia(e); if (a) mostrarPrevia(a); else esconderPrevia(); });
document.addEventListener("focusin", (e) => { const a = alvoPrevia(e); if (a && a.matches(":focus-visible")) mostrarPrevia(a); else esconderPrevia(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") esconderPrevia(); });

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-id]");
  if (Site.nome === "estante") Site.posicao = scrollY;
  Site.clicada = a;
});
document.querySelector(".pular").addEventListener("click", (e) => { e.preventDefault(); Site.raiz.focus(); });
addEventListener("hashchange", () => Site.trocar());

let espera, larguraAntes = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === larguraAntes) return;
  larguraAntes = innerWidth;
  clearTimeout(espera);
  espera = setTimeout(() => { if (Site.redesenhar) Site.redesenhar(); else if (Site.nome === "serie") Site.abrir(); }, 120);
});

Estante.carregar();
Site.avisar();
Site.abrir();
if (Site.nome === "serie") Site.aberta = Site.rota().id;
/* As medidas dependem da fonte: refaz quando ela terminar de carregar. */
Promise.all([document.fonts.load('800 20px Anybody'), document.fonts.load('400 16px "Instrument Sans"')]).then(() => { if (Site.nome !== "colocar") Site.abrir(); }).catch(() => {});
