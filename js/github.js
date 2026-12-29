/* Publica as mudanças direto no repositório, sem passar pela pasta do projeto.
   A chave de acesso fica só no navegador de quem a colou. */
const REPO = { dono: "luccas03x", nome: "Minha-Estante-de-Series", ramo: "main" };
const CHAVE_GITHUB = "minha-estante-github";

const GitHub = {
  chave() { try { return localStorage.getItem(CHAVE_GITHUB) || ""; } catch (e) { return ""; } },
  ligar(c) { localStorage.setItem(CHAVE_GITHUB, c); },
  desligar() { try { localStorage.removeItem(CHAVE_GITHUB); } catch (e) {} },

  async pedir(caminho, { chave = this.chave(), metodo = "GET", corpo, cru } = {}) {
    let r;
    try {
      r = await fetch("https://api.github.com/repos/" + REPO.dono + "/" + REPO.nome + caminho, {
        method: metodo,
        cache: "no-store",
        headers: { Authorization: "Bearer " + chave, Accept: cru ? "application/vnd.github.raw+json" : "application/vnd.github+json" },
        body: corpo ? JSON.stringify(corpo) : undefined
      });
    } catch (e) { throw new Error("Não consegui falar com o GitHub. Veja sua internet e tente de novo."); }
    if (r.status === 401) throw new Error("O GitHub não aceitou a chave. Ela pode ter vencido: crie outra e cole de novo.");
    if (r.status === 403 || r.status === 404) throw new Error("A chave não tem permissão para gravar neste repositório. Confira se você escolheu o " + REPO.nome + " e a permissão Contents: Read and write.");
    if (r.status === 409 || r.status === 422) { const e = new Error("O repositório mudou enquanto eu enviava. Tente publicar de novo."); e.mudou = true; throw e; }
    if (!r.ok) throw new Error("O GitHub respondeu com erro " + r.status + ". Tente de novo daqui a pouco.");
    return cru ? r.text() : r.json();
  },

  /* Cria um blob solto, fora de qualquer commit: só funciona se a chave puder gravar, e não muda nada no repositório. */
  testar(chave) { return this.pedir("/git/blobs", { chave, metodo: "POST", corpo: { content: "estante", encoding: "utf-8" } }); },

  async publicar(tentativa = 1) {
    const ponta = (await this.pedir("/git/ref/heads/" + REPO.ramo)).object.sha;
    const arvore = (await this.pedir("/git/commits/" + ponta)).tree.sha;
    /* Parte da versão que está no GitHub agora, não da que este navegador abriu. */
    const atual = await this.pedir("/contents/dados/series.js?ref=" + ponta, { cru: true });
    let lista;
    try { lista = JSON.parse(atual.slice(atual.indexOf("{"), atual.lastIndexOf("}") + 1)).series; }
    catch (e) { throw new Error("O arquivo dados/series.js do GitHub está com algum erro, então não publiquei nada."); }
    const { texto, imagens, atualizado } = Estante.gerar(Estante.aplicar(lista));
    const itens = [{ path: "dados/series.js", mode: "100644", type: "blob", content: texto }];
    for (const im of imagens) {
      const b = await this.pedir("/git/blobs", { metodo: "POST", corpo: { content: im.dados.split(",")[1], encoding: "base64" } });
      itens.push({ path: "capas/" + im.nome, mode: "100644", type: "blob", sha: b.sha });
    }
    const novaArvore = await this.pedir("/git/trees", { metodo: "POST", corpo: { base_tree: arvore, tree: itens } });
    const commit = await this.pedir("/git/commits", { metodo: "POST", corpo: { message: this.mensagem(), tree: novaArvore.sha, parents: [ponta] } });
    try { await this.pedir("/git/refs/heads/" + REPO.ramo, { metodo: "PATCH", corpo: { sha: commit.sha } }); }
    catch (e) { if (e.mudou && tentativa < 3) return this.publicar(tentativa + 1); throw e; }
    Estante.marcarSalvo(atualizado);
  },

  mensagem() {
    const nomes = Object.entries(Estante.mudancas).map(([id, s]) => (s ? s.nome : id));
    return "Atualizar estante: " + (nomes.length > 3 ? nomes.length + " séries" : juntar(nomes));
  }
};

function paginaPublicar(raiz) {
  const ligado = !!GitHub.chave();
  const criar = "https://github.com/settings/personal-access-tokens/new?name=Minha%20Estante&description=Publicar%20pelo%20site&target_name=" + REPO.dono + "&expires_in=366&contents=write";
  raiz.innerHTML = `<div class="pagina publicar"><h1>Publicar<br>pelo site</h1>
  ${ligado ? `<p>Este navegador está ligado ao GitHub. Quando você mudar a estante, use o botão <strong>Publicar</strong> no aviso do topo.</p>
  <div class="acoes"><a class="botao" href="#/">Ir para a estante</a><button type="button" class="texto" id="desligar">Desligar este navegador</button></div>`
  : `<p>Para o dono da estante: com uma chave do GitHub, as mudanças vão direto para o site, até pelo celular. Você só precisa fazer isso uma vez em cada navegador.</p>
  <ol>
    <li><a href="${criar}" target="_blank" rel="noopener">Abra a página de criar chave no GitHub</a>. O nome, a validade e a permissão já vêm preenchidos.</li>
    <li>Em <strong>Repository access</strong>, marque <strong>Only select repositories</strong> e escolha só o <strong>${REPO.nome}</strong>.</li>
    <li>Em <strong>Permissions</strong>, confira se <strong>Contents</strong> está como <strong>Read and write</strong>.</li>
    <li>Clique em <strong>Generate token</strong>, copie a chave e cole aqui.</li>
  </ol>
  <form id="ligar" novalidate><label class="campo">Chave do GitHub<input id="chave" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_..."></label>
  <p class="dica">A chave fica guardada só neste navegador. Não use em computador de outras pessoas e não mande para ninguém.</p>
  <p class="erro" id="erro-chave" role="alert" hidden></p>
  <div class="acoes"><button class="botao" type="submit">Ligar</button><a class="texto" style="display:inline-flex;align-items:center" href="#/">Agora não</a></div></form>`}</div>`;
  const d = raiz.querySelector("#desligar");
  if (d) d.addEventListener("click", () => { GitHub.desligar(); Site.avisar(); Site.abrir(); });
  const f = raiz.querySelector("#ligar");
  if (f) f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const chave = f.querySelector("#chave").value.trim(), b = f.querySelector("button"), erro = f.querySelector("#erro-chave");
    if (!chave) { erro.textContent = "Cole a chave primeiro."; erro.hidden = false; return; }
    b.disabled = true; b.textContent = "Conferindo..."; erro.hidden = true;
    try { await GitHub.testar(chave); GitHub.ligar(chave); Site.avisar(); Site.abrir(); }
    catch (x) { erro.textContent = x.message; erro.hidden = false; b.disabled = false; b.textContent = "Ligar"; }
  });
}
