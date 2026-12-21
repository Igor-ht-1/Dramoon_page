# Dramoon — catálogo atualizado por planilha

## Atualizar os itens

Edite o arquivo `catalog.csv`.

Colunas:
- `code`: código único da peça
- `category`: brecho, argila, canecas ou artes
- `subcategory`: saias, bolsas, calcados, incensarios, cinzeiros, isqueiros etc.
- `name`: nome da peça
- `price`: preço com ponto, por exemplo `35` ou vazio para “A combinar”
- `status`: `available`, `reserved` ou `sold`
- `sizes`: tamanho único ou vários separados por `|`
- `note`: descrição curta
- `image`: caminho manual de imagem, somente se não usar o padrão por código
- `images`: caminhos manuais extras, separados por `|`; normalmente deixe vazio
- `emoji`: emoji usado quando não houver imagem
- `color`: cor de fundo em hexadecimal

Ao recarregar a página, o site lê novamente o CSV.

### Padrão das fotos

As fotos são encontradas automaticamente pelo código da peça. Salve-as em `catalog_images` com o código exato do CSV, um hífen e a numeração com dois dígitos, por exemplo `BR-007-01.png`, `BR-007-02.png` e assim por diante até `06`. A numeração deve começar em `01` e seguir sem pular números.

O site aceita `.jpg`, `.jpeg`, `.png` e `.webp` em letras minúsculas. Basta colocar o próximo arquivo na pasta; não precisa preencher `image` ou `images`. Ao recarregar, ele entra no carrossel. O padrão funciona para Brechó, Argila, Canecas e Artes.

## Visualizar localmente

Abra um terminal na pasta e execute:

```powershell
python -m http.server 5500
```

Depois acesse `http://localhost:5500/`.

## Atualizar pelo GitHub

Edite `catalog.csv` e envie a alteração para o repositório. Depois que o GitHub Pages concluir a publicação, recarregue o site para buscar as peças atualizadas. O catálogo é carregado novamente a cada abertura ou recarga da página.

## Google Planilhas

Você também pode manter o catálogo no Google Planilhas e publicar somente a aba como CSV. Basta configurar a opção de arquivo publicado para atualizar o conteúdo em `catalog.csv` ou integrar o link no JavaScript.
