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

  /* Abrir: a caixa sai da prateleira, cresce só com a cor dela e depois entram a foto, o nome e o texto.
     Fechar: o conteúdo some e a cor encolhe até virar a caixa de novo. Os tempos estão em milissegundos. */
  async trocar() {
    const { pagina, id } = this.rota(), alvo = this.clicada, veioDaSerie = this.nome === "serie" && this.aberta;
    this.clicada = null;
    this.parar();
    const vez = this.vez, serie = pagina === "serie" && Estante.achar(id);
    const abrindo = serie && alvo && alvo.isConnected && alvo.dataset.id === id;
    const fechando = !abrindo && veioDaSerie && ["", "top10", "notas", "anos"].includes(pagina);
    const mostrar = () => { this.abrir(); this.aberta = pagina === "serie" ? id : null; this.raiz.focus({ preventScroll: true }); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !(abrindo || fechando)) { mostrar(); return; }

    const mover = (el, quadros, duration, delay = 0, easing = "cubic-bezier(.2, .7, .2, 1)") => {
      const a = el.animate(quadros, { duration, delay, easing, fill: "both" });
      this.movendo.push(a);
      return a.finished.catch(() => {});
    };
    const recorte = (el) => { const r = el.getBoundingClientRect(), h = document.documentElement; return `inset(${r.top}px ${h.clientWidth - r.right}px ${h.clientHeight - r.bottom}px ${r.left}px round 3px 3px 0px 0px)`; };
    const tudo = "inset(0px 0px 0px 0px round 0px 0px 0px 0px)", crescer = "cubic-bezier(.6, 0, .2, 1)";
    const cobrir = (cor) => { const t = this.tampa = document.createElement("div"); t.className = "tampa"; t.style.background = cor; document.body.append(t); return t; };
    const partes = (seletor) => [...document.querySelectorAll(seletor)];

    if (abrindo) {
      const lombada = alvo.matches(".lombada, .deitada"), cor = coresDe(serie)[0], img = imagemDe(serie);
      const foto = img ? Object.assign(new Image(), { src: img }).decode().catch(() => {}) : null;
      esconderPrevia();
      if (lombada) {
        [...alvo.children].forEach((el) => mover(el, { opacity: 0 }, 130, 90, "linear"));
        await mover(alvo, { transform: alvo.matches(".deitada") ? "translateX(12px)" : "translateY(-34px)" }, 220);
        if (vez !== this.vez) return;
      }
      const tampa = cobrir(cor), caixa = recorte(alvo);
      if (lombada) mover(tampa, { backgroundColor: [getComputedStyle(alvo).backgroundColor, cor] }, 200, 0, "linear");
      else mover(tampa, { opacity: [0, 1] }, 140, 0, "linear");
      await mover(tampa, { clipPath: [caixa, tudo] }, 540, 0, crescer);
      if (foto) await Promise.race([foto, new Promise((r) => setTimeout(r, 300))]);
      if (vez !== this.vez) return;
      mostrar();
      partes(".topo").forEach((el) => mover(el, { opacity: [0, 1] }, 300, 120, "linear"));
      partes(".faixa").forEach((el) => mover(el, { clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] }, 560));
      partes(".placa").forEach((el) => mover(el, { opacity: [0, 1], transform: ["translateY(36px)", "none"] }, 460, 120));
      const fim = partes(".miolo > :not(.placa)").map((el) => mover(el, { opacity: [0, 1] }, 320, 320, "linear"));
      tampa.remove();
      await Promise.all(fim);
    } else {
      const cor = getComputedStyle(document.body).backgroundColor;
      await Promise.all(partes(".topo, .serie").map((el) => mover(el, { opacity: 0 }, 170, 0, "linear")));
      if (vez !== this.vez) return;
      const tampa = cobrir(cor);
      mostrar();
      this.movendo.forEach((a) => a.cancel());
      const destino = partes(`#conteudo [data-id="${CSS.escape(veioDaSerie)}"]`).find((el) => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; });
      if (destino) {
        const lombada = destino.matches(".lombada, .deitada"), nomes = lombada ? [...destino.children] : [];
        const escrever = nomes.map((el) => mover(el, { opacity: [0, 1] }, 200, 520, "linear"));
        if (lombada) mover(tampa, { backgroundColor: [cor, getComputedStyle(destino).backgroundColor] }, 200, 320, "linear");
        await mover(tampa, { clipPath: [tudo, recorte(destino)] }, 520, 0, crescer);
        if (!lombada) await mover(tampa, { opacity: [1, 0] }, 160, 0, "linear");
        tampa.remove();
        await Promise.all(escrever);
      } else await mover(tampa, { opacity: [1, 0] }, 260, 0, "linear");
    }
    if (vez === this.vez) this.parar();
  },

  /* Encerra a animação que estiver no meio, por exemplo quando clicam em voltar antes do fim. */
  vez: 0,
  movendo: [],
  tampa: null,
  parar() {
    this.vez++;
    this.movendo.forEach((a) => a.cancel());
    this.movendo = [];
    if (this.tampa) this.tampa.remove();
    this.tampa = null;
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
