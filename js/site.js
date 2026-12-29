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
    this.redesenhar = null;
    let nome = "estante", titulo = "Minha estante de séries";
    if (pagina === "serie") { nome = "serie"; paginaSerie(this.raiz, id); titulo = (Estante.achar(id) || { nome: "Não encontrada" }).nome + " | Minha estante"; }
    else if (pagina === "top10") { nome = "top10"; paginaTop10(this.raiz); titulo = "Meu Top 10 | Minha estante"; }
    else if (pagina === "notas") { nome = "notas"; paginaNotas(this.raiz); titulo = "Notas | Minha estante"; }
    else if (pagina === "colocar") { nome = "colocar"; paginaColocar(this.raiz, id); titulo = (id ? "Editar" : "Colocar na estante") + " | Minha estante"; }
    else this.redesenhar = paginaEstante(this.raiz);
    document.title = titulo;
    document.querySelectorAll("[data-rota]").forEach((a) => { if (a.dataset.rota === nome) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue("--fundo").trim() || "#DDEAF4";
    scrollTo(0, nome === "estante" ? this.posicao : 0);
    this.nome = nome;
  },

  /* A lombada clicada vira a caixa aberta. */
  trocar() {
    const alvo = this.clicada;
    this.clicada = null;
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || calmo || !alvo) { this.abrir(); this.raiz.focus({ preventScroll: true }); return; }
    alvo.style.viewTransitionName = "caixa";
    const t = document.startViewTransition(() => {
      this.abrir();
      const d = this.raiz.querySelector(".box .dorso");
      if (d) d.style.viewTransitionName = "caixa";
    });
    t.finished.finally(() => { const d = this.raiz.querySelector(".box .dorso"); if (d) d.style.viewTransitionName = ""; this.raiz.focus({ preventScroll: true }); });
  },

  avisar(texto) {
    const a = document.getElementById("aviso");
    if (!Estante.alterada && !texto) { a.hidden = true; return; }
    const salvo = !!Estante.salvo;
    a.hidden = false;
    a.innerHTML = `<div><p>${texto || (salvo
      ? "Já salvo no projeto. Agora é só enviar pelo GitHub Desktop."
      : "Você mudou a estante, mas só neste navegador. Salve no projeto e depois envie pelo GitHub Desktop.")}</p>${salvo ? "" : '<button type="button" class="botao" id="salvar">Salvar no projeto</button>'}<button type="button" class="texto" id="desfazer">Descartar mudanças</button></div>`;
    if (salvo) a.querySelector("#desfazer").remove();
    const s = a.querySelector("#salvar"), d = a.querySelector("#desfazer");
    if (s) s.addEventListener("click", async () => {
      const r = await salvarNoProjeto();
      if (r.cancelado) return;
      if (r.erro) this.avisar(r.erro);
      else if (r.gravou) this.avisar("Salvo na pasta do projeto. Agora é só abrir o GitHub Desktop e enviar.");
      else this.avisar("Baixei o arquivo series.js. Coloque ele na pasta dados do projeto, no lugar do antigo" + (r.imagens.length ? ", e " + juntar(r.imagens) + " na pasta capas" : "") + ". Depois envie pelo GitHub Desktop.");
    });
    if (d) d.addEventListener("click", () => {
      if (!d.dataset.certeza) { d.dataset.certeza = 1; d.textContent = "Perder tudo o que mudou? Clique de novo"; return; }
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
  previaEl.innerHTML = `${img ? `<img src="${esc(img)}" alt="">` : ""}<strong>${esc(s.nome)}</strong>${esc(situacao(s))}`;
  previaEl.hidden = false;
  const r = alvo.getBoundingClientRect(), p = previaEl.getBoundingClientRect(), folga = 14;
  let x = r.right + folga;
  if (x + p.width > innerWidth - 8) x = r.left - p.width - folga;
  const y = Math.max(8, Math.min(r.top - 10, innerHeight - p.height - 8));
  previaEl.style.left = x + scrollX + "px";
  previaEl.style.top = y + scrollY + "px";
}
const temMouse = matchMedia("(hover: hover) and (pointer: fine)");
const alvoPrevia = (e) => e.target.closest && e.target.closest(".lombada[data-id], .coluna a[data-id], .largadas a[data-id]");
document.addEventListener("mouseover", (e) => { if (!temMouse.matches) return; const a = alvoPrevia(e); if (a) mostrarPrevia(a); else esconderPrevia(); });
document.addEventListener("focusin", (e) => { const a = alvoPrevia(e); if (a && a.matches(":focus-visible")) mostrarPrevia(a); else esconderPrevia(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") esconderPrevia(); });

document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-id]");
  if (Site.nome === "estante") Site.posicao = scrollY;
  Site.clicada = a && a.classList.contains("lombada") ? a : null;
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
/* As medidas dependem da fonte: refaz quando ela terminar de carregar. */
Promise.all([document.fonts.load('800 20px Anybody'), document.fonts.load('400 16px "Instrument Sans"')]).then(() => { if (Site.nome !== "colocar") Site.abrir(); }).catch(() => {});
