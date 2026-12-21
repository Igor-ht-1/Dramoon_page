# Guia rápido do back-end estático

## Atualizar peças

Edite `catalog.csv` e recarregue o site.

### Colunas

- `code`: código único da peça
- `category`: `brecho`, `argila`, `canecas` ou `artes`
- `subcategory`: tipo da peça
- `name`: nome exibido
- `price`: preço com ponto, vazio para “A combinar”
- `status`: `available`, `reserved` ou `sold`
- `sizes`: um tamanho ou vários separados por `|`
- `note`: descrição curta
- `image`: caminho da foto, por exemplo `media/BR-001-1.jpg`
- `emoji`: usado apenas se não houver foto
- `color`: cor de fundo hexadecimal

## Postar fotos

Coloque os arquivos em `media/` usando o padrão `CODIGO-NUMERO.jpg`.

Exemplo: `BR-001-1.jpg`.

## Criar cupons

Edite `promotions.csv`:

- `code`: código digitado pelo cliente
- `discount_percent`: porcentagem
- `minimum`: valor mínimo da compra
- `active`: `1` ativo, `0` inativo

## Promoção automática

Compras com subtotal a partir de R$ 100 recebem 10% de desconto automaticamente.

## Fretes

Fretes pré-definidos estão em `app.js`, em `SHIPPING_OPTIONS`:

- Goiânia
- Senador Canedo
- Retirada
- A combinar

Para alterar valores, edite o objeto correspondente.

## Identidade visual das categorias

Em `app.js`, dentro de `CATEGORIES`, cada categoria aceita um logo opcional:

- `logo`: caminho da imagem, exibida junto ao nome completo da categoria

Exemplo: `logo: "media/logos/brecho.svg"`

Sem logo, a categoria aparece somente com seu nome, sem abreviação.
