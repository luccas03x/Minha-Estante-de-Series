/* Desenho das caixas: largura = episódios, altura = nota, cor = gênero principal. */
const limitar = (min, x, max) => Math.max(min, Math.min(max, x));

/* aperto: quanto a caixa afina para a prateleira caber (1 = largura normal). */
function medidas(s, zoom = 1, aperto = 1) {
  const largura = Math.round((21 + Math.sqrt(totalEpisodios(s)) * 2.6) * zoom * aperto);
  const altura = Math.round((190 + (s.nota || 6) * 18) * zoom);
  const espaco = altura - 62 * zoom;
  let letra = limitar(16 * zoom, Math.round(largura * 0.52), 31 * zoom);
  let em = 0.62 * letra * Math.max(1, s.nome.length);
  if (em * 0.62 > espaco) { letra = Math.max(12, Math.round(letra * espaco / (em * 0.62))); em = 0.62 * letra * s.nome.length; }
  const esticada = Math.round(limitar(50, 90 * Math.pow(espaco / em, 1.25), 150));
  return { largura, altura, letra, esticada };
}

function lombada(s, { zoom = 1, link = true, apagada = false, aperto = 1 } = {}) {
  const m = medidas(s, zoom, aperto);
  const [fundo, texto] = s.status === "quero" ? ["#F6FAFD", "#14213D"] : coresDe(s);
  const marca = s.status !== "assistida" && s.parou && s.parou[0]
    ? `<span class="marcador" aria-hidden="true">T${s.parou[0]}${s.parou[1] ? "<br>E" + s.parou[1] : ""}</span>` : "";
  const classe = "lombada" + (s.status === "quero" ? " embalada" : "") + (apagada ? " apagada" : "");
  const estilo = `width:${m.largura}px;height:${m.altura}px;background:${fundo};color:${texto}`;
  const miolo = `${marca}<span class="nome" style="font-size:${m.letra}px;font-stretch:${m.esticada}%">${esc(s.nome)}</span><span class="numero">${s.nota || ""}</span>`;
  if (!link) return `<div class="${classe}" style="${estilo}">${miolo}</div>`;
  const fala = s.nome + ". " + situacao(s) + (s.nota ? ". Nota " + s.nota : "");
  return `<a class="${classe}" href="#/serie/${s.id}" data-id="${s.id}" aria-label="${esc(fala)}" style="${estilo}"${apagada ? ' tabindex="-1"' : ""}>${miolo}</a>`;
}

/* Corrige o que a estimativa não acertou: nenhum nome pode passar da caixa. */
function ajustarLombadas(raiz) {
  raiz.querySelectorAll(".lombada, .dorso").forEach((l) => {
    const nome = l.querySelector(".nome");
    const numero = l.querySelector(".numero");
    if (!nome) return;
    const e = getComputedStyle(l);
    const livre = l.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom) - (numero.offsetHeight || 0) - 8;
    if (nome.offsetHeight <= livre) return;
    let estica = parseFloat(nome.style.fontStretch) || 100;
    while (nome.offsetHeight > livre && estica > 50) { estica = Math.max(50, estica - 5); nome.style.fontStretch = estica + "%"; }
    let letra = parseFloat(getComputedStyle(nome).fontSize);
    while (nome.offsetHeight > livre && letra > 9) { letra -= 1; nome.style.fontSize = letra + "px"; }
  });
}

/* Afina todas as caixas por igual para as assistidas caberem em uma prateleira só.
   Até 78% ainda dá para ler bem. Se nem assim couber, volta ao normal e desce para outra prateleira. */
function apertoPara(grupos, larguraTotal) {
  const g = grupos.find((x) => x.chave === "assistida");
  if (!g) return 1;
  const soma = (a) => g.series.reduce((t, s) => t + medidas(s, 1, a).largura + 4, 0);
  for (let a = 1; a >= 0.78; a -= 0.01) if (soma(a) <= larguraTotal) return a;
  return 1;
}

/* Distribui os grupos em prateleiras que cabem na largura da tela. */
function prateleiras(grupos, larguraTotal, aperto = 1) {
  const linhas = [];
  let atual = null, livre = 0;
  const nova = () => { atual = []; linhas.push(atual); livre = larguraTotal; };
  for (const g of grupos) {
    const larguras = g.series.map((s) => medidas(s, 1, aperto).largura + 4);
    const soma = Math.max(larguras.reduce((a, b) => a + b, 0), g.rotulo.length * 8.6);
    if (!atual || (atual.length && soma + 44 > livre)) nova();
    if (atual.length) livre -= 44;
    let trecho = { ...g, series: [], primeiro: true };
    let usado = 0;
    atual.push(trecho);
    g.series.forEach((s, i) => {
      if (usado + larguras[i] > livre && trecho.series.length) {
        nova();
        trecho = { ...g, series: [], primeiro: false };
        usado = 0;
        atual.push(trecho);
      }
      trecho.series.push(s);
      usado += larguras[i];
    });
    livre -= Math.max(usado, trecho.primeiro ? g.rotulo.length * 8.6 : 0);
  }
  return linhas;
}

/* No celular as caixas ficam deitadas: comprimento = nota, altura = episódios. */
function deitada(s, larguraTotal) {
  const [fundo, texto] = s.status === "quero" ? ["#F6FAFD", "#14213D"] : coresDe(s);
  const largura = Math.round(larguraTotal * (0.42 + (s.nota || 6) * 0.058));
  const altura = Math.round(limitar(44, 30 + Math.sqrt(totalEpisodios(s)) * 2.6, 74));
  const onde = s.status !== "assistida" ? ondeParei(s, true) : "";
  const espaco = largura - 66 - (onde ? onde.length * 8 + 18 : 0);
  let letra = limitar(18, Math.round(altura * 0.46), 30);
  if (0.36 * letra * s.nome.length > espaco) letra = Math.max(12, Math.floor(espaco / (0.36 * s.nome.length)));
  const esticada = Math.round(limitar(50, 100 * espaco / (s.nome.length * letra * 0.68), 135));
  return `<a class="deitada${s.status === "quero" ? " embalada" : ""}" href="#/serie/${s.id}" data-id="${s.id}" style="width:${largura}px;height:${altura}px;background:${fundo};color:${texto}"><span style="font-size:${letra}px;font-stretch:${esticada}%">${esc(s.nome)}</span>${onde ? `<span class="onde">${onde}</span>` : ""}<span class="numero">${s.nota || ""}</span></a>`;
}
