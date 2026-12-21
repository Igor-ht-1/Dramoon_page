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
- `image`: caminho da imagem ou vazio
- `emoji`: emoji usado quando não houver imagem
- `color`: cor de fundo em hexadecimal

Ao recarregar a página, o site lê novamente o CSV.

## Visualizar localmente

Abra um terminal na pasta e execute:

```powershell
python -m http.server 5500
```

Depois acesse `http://localhost:5500/Dramoon.html`.

## Google Planilhas

Você também pode manter o catálogo no Google Planilhas e publicar somente a aba como CSV. Basta configurar a opção de arquivo publicado para atualizar o conteúdo em `catalog.csv` ou integrar o link no JavaScript.
