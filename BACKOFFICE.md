# Guia rápido do back-end estático

## Atualizar peças

Edite `catalog.csv` e recarregue o site.

O gerenciador de cadastro fica em `Dramoon_admin/catalog-admin.html`, fora da pasta publicada da vitrine. Abra-o localmente e selecione o `catalog.csv` atual para preservar os itens existentes. Ele sugere códigos por tipo e gera o catálogo e as fotos organizados em um ZIP. Não copie a pasta `Dramoon_admin` para a publicação.

### Colunas

- `code`: código único da peça
- `category`: `brecho`, `argila`, `canecas` ou `artes`
- `subcategory`: tipo da peça
- `name`: nome exibido
- `price`: preço com ponto, vazio para “A combinar”
- `status`: `available`, `reserved` ou `sold`
- `sizes`: um tamanho ou vários separados por `|`
- `note`: descrição curta
- `image`: caminho manual da foto principal; normalmente deixe vazio para usar as fotos reconhecidas automaticamente em `catalog_images`
- `emoji`: usado apenas se não houver foto
- `color`: cor de fundo hexadecimal
- `product_colors`: cor ou cores reais da peça, separadas por `|` (ex.: `preto|marrom`); usado no filtro de cor do Brechó

## Postar fotos

Coloque os arquivos em `catalog_images/` usando o padrão `CODIGO-NUMERO.jpg`, por exemplo `VE-001-1.jpg` ou `BL-001-1.jpg`. Até seis fotos por peça, começando em `1` e sem pular números. O site também aceita o formato antigo com dois dígitos.

Prefixos de roupas: `VE` vestidos, `SA` saias, `BL` blusas/camisas, `CL` calças/shorts, `CS` casacos, `SP` sapatos, `BO` bolsas e `AC` acessórios. Argila usa `AR`, canecas `CN` e artes `AT`. Cada tipo tem sua própria sequência iniciada em `001`; registros antigos podem manter os códigos atuais. Ao carregar o CSV, o gerenciador também conta os registros antigos pela categoria e subcategoria, mesmo que tenham códigos como `BR-001`, e sugere o próximo número sem renomeá-los.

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
