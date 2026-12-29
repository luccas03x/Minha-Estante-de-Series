<h1 align="center">Minha Estante de Séries</h1>
<p align="center"><i>As séries que eu assisti, larguei e ainda quero ver, guardadas numa estante em que cada caixa é uma série</i></p>

<p align="center">
  <img src="img/banner.png" alt="Telas da Minha Estante de Séries: a estante com as caixas coloridas no computador e a caixa aberta de Breaking Bad no celular" width="100%">
</p>

<p align="center">
  <a href="https://luccas03x.github.io/Minha-Estante-de-Series/"><b>🔗 Abrir a estante no navegador</b></a>
</p>

---

## 📌 Sobre o projeto

A **Minha Estante de Séries** é um site pessoal com todas as séries que eu acompanho desde **2016**. Antes, elas ficavam numa página do meu **Notion**, com uma tabela, uma galeria de capas e um Top 10. Depois de transformar as minhas [anotações da faculdade](https://github.com/luccas03x/Engenharia-de-Software) num site, gostei tanto do resultado que quis fazer o mesmo com as séries.

Em vez de mais uma lista, o site é uma **estante**. Cada série é uma caixa, como as antigas caixas de DVD, e o formato da caixa já conta um pouco sobre ela:

| Na caixa | O que significa |
|---|---|
| 🎨 **Cor** | O gênero principal da série |
| ↔️ **Largura** | A quantidade de episódios |
| ↕️ **Altura** | A minha nota |
| 🔖 **Marcador** | A temporada e o episódio em que eu parei |
| 📦 **Caixa branca** | Ainda está na embalagem: é uma série que eu quero ver |

O site tem:

- **Estante**, com as séries separadas em **assistidas, assistindo, larguei, em pausa e quero ver**
- **Capas**: um botão troca as caixas por uma galeria, parecida com a que eu tinha no Notion
- **Filtros** por gênero e plataforma, busca por série ou personagem, e ordem por gênero, nota, episódios, ano ou nome
- **Caixa aberta**: a página de cada série, com a cor da caixa, o que eu achei, a ficha e um **disco por temporada**, dividido em episódios. Os que eu não vi ficam apagados
- **Top 10**, com os pôsteres das minhas favoritas
- **Notas**: as séries empilhadas pela nota que eu dei, e quanto eu vi de cada uma antes de largar
- **Colocar na estante**: um formulário em que a caixa muda de cor, largura e altura enquanto é preenchido
- **Layout responsivo**: no celular, as caixas ficam deitadas, uma em cima da outra

<p align="center">
  <img src="img/caixa.png" alt="Caixa aberta de The Walking Dead, com a capa, o texto, a ficha e um disco para cada uma das 11 temporadas" width="820">
  <br>
  <sub>A caixa aberta de The Walking Dead. Os episódios apagados são os que eu não vi</sub>
</p>

## 💾 Como as séries ficam salvas

Não tem banco de dados nem servidor: todas as séries ficam no arquivo `dados/series.js`. O GitHub Pages não deixa o site gravar nada no repositório, então uma mudança passa por três lugares:

1. **No navegador.** Quando eu coloco ou edito uma série, a mudança fica guardada no `localStorage`, e um aviso aparece no topo do site.
2. **Na pasta do projeto.** O botão **Salvar no projeto** grava o `series.js` e as capas novas direto na pasta, no Chrome e no Edge. Nos outros navegadores, ele baixa os arquivos.
3. **No GitHub.** Eu envio as mudanças pelo GitHub Desktop, e o site atualiza para todo mundo.

Quem visita o site também pode mexer na estante, mas a mudança só aparece no navegador da própria pessoa.

### De onde vêm os dados

| Dado | De onde vem |
|---|---|
| **Notas, textos, personagens favoritos e onde parei** | Do meu Notion |
| **Capas e pôsteres** | Os que eu já usava no Notion |
| **Onde assistir e nota no IMDb** | Consultados no [JustWatch](https://www.justwatch.com/br) do Brasil em 29/12/2026 |
| **Séries novas** (anos, temporadas, episódios e capa) | Buscados na hora na API do [TVmaze](https://www.tvmaze.com/api), que é gratuita e não precisa de chave |

## 🛠️ Tecnologias

- HTML5, CSS3 e JavaScript puro, sem frameworks e sem bibliotecas
- API do [TVmaze](https://www.tvmaze.com/api) (dados sob a licença CC BY-SA)
- `localStorage` (mudanças que ainda não foram salvas no projeto)
- File System Access API (gravar direto na pasta do projeto)
- View Transitions API (a caixa que se abre ao ser clicada)
- Canvas (reduzir as capas novas antes de salvar)
- Fontes Anybody e Instrument Sans, guardadas no projeto
- GitHub Pages para publicar

## 📁 Estrutura

```
Minha-Estante-de-Series/
├── index.html
├── css/
│   └── estilo.css
├── js/
│   ├── dados.js        # lê, guarda e salva as séries
│   ├── caixas.js       # desenha as caixas e monta as prateleiras
│   ├── paginas.js      # estante, caixa aberta, Top 10 e notas
│   ├── formulario.js   # colocar e editar séries, busca no TVmaze
│   └── site.js         # troca de páginas, avisos e prévia com a capa
├── dados/
│   └── series.js       # todas as séries
├── capas/              # uma capa deitada para cada série
├── posteres/           # pôsteres do Top 10
├── fontes/             # fontes e licenças
└── img/                # imagens do README
```

## 🌐 Versão web

O site está no GitHub Pages: **[luccas03x.github.io/Minha-Estante-de-Series](https://luccas03x.github.io/Minha-Estante-de-Series/)**

## ▶️ Como executar

Não precisa instalar nada.

1. Clone o repositório, ou baixe em **Code → Download ZIP**:
   ```bash
   git clone https://github.com/luccas03x/Minha-Estante-de-Series.git
   ```
2. Abra o arquivo `index.html` no navegador.

Para montar a sua própria estante, apague as séries da lista em `dados/series.js` e coloque as suas pelo site.

## 🤖 Uso de IA no desenvolvimento

A Minha Estante de Séries foi feita com a ajuda do Claude. Ele me ajudou a:

- transformar a minha página do Notion num site e criar o visual da estante;
- programar as caixas, as prateleiras, os discos e o formulário;
- salvar as mudanças na pasta do projeto e buscar as séries novas no TVmaze;
- conferir em quais plataformas cada série está hoje.

Da minha parte, a ideia, as notas, os textos e as capas vieram da página que eu já tinha no Notion. Escolhi a estante entre duas versões de layout, decidi o que deveria aparecer em cada tela, testei o site, pedi os ajustes e publiquei o projeto no GitHub Pages.
