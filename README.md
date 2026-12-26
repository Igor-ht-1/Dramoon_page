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
- `product_colors`: cor ou cores reais da peça, separadas por `|` (usado no filtro de cor do Brechó)

Ao recarregar a página, o site lê novamente o CSV.

O gerenciador de cadastro é uma ferramenta local, mantida fora da pasta publicada do site. Abra `Dramoon_admin/catalog-admin.html`, selecione o `catalog.csv` atual, cadastre as peças e baixe o ZIP. Ele gera códigos separados por tipo e organiza até seis fotos por peça. Extraia o pacote, substitua `catalog.csv` e copie as novas fotos para `catalog_images`, mantendo as imagens que já estavam lá. Não copie a pasta `Dramoon_admin` para a publicação.

### Padrão das fotos

As fotos são encontradas automaticamente pelo código da peça. Salve-as em `catalog_images` com o código exato do CSV, um hífen e a numeração, por exemplo `VE-001-1.jpg`, `VE-001-2.jpg`, `BL-001-1.jpg` e assim por diante até seis fotos. A numeração deve começar em `1` e seguir sem pular números. O site também continua aceitando o formato antigo com dois dígitos, como `BR-007-01.png`.

O site aceita `.jpg`, `.jpeg`, `.png` e `.webp` em letras minúsculas. Basta colocar o próximo arquivo na pasta; não precisa preencher `image` ou `images`. Ao recarregar, ele entra no carrossel. O padrão funciona para Brechó, Argila, Canecas e Artes.

### Prefixos dos códigos

O gerenciador sugere o próximo código disponível por tipo, começando em `001`:

| Tipo | Prefixo | Subcategoria |
|---|---|---|
| Vestidos | `VE` | `vestidos` |
| Saias | `SA` | `saias` |
| Blusas e camisas | `BL` | `camisas` |
| Calças e shorts | `CL` | `calcas` |
| Casacos | `CS` | `casacos` |
| Sapatos | `SP` | `calcados` |
| Bolsas | `BO` | `bolsas` |
| Acessórios | `AC` | `acess` |
| Argila fria | `AR` | `incensarios`, `cinzeiros` ou `isqueiros` |
| Canecas | `CN` | sem subcategoria |
| Artes | `AT` | sem subcategoria |

Peças antigas podem manter seus códigos. Ao carregar o CSV, o gerenciador conta as peças existentes pela categoria e subcategoria mesmo que ainda usem códigos antigos; por exemplo, se já houver um vestido `BR-...`, a próxima sugestão será `VE-002`. Também considera o maior número já usado no prefixo novo e não renomeia os códigos antigos.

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
