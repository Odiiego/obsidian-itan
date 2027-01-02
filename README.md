# Itan

**Decida melhor hoje. Releia sua história depois.**

O Itan é um plugin para o Obsidian que ajuda você a gastar melhor, acompanhar
suas metas e lembrar do que viveu. Você anota uma vez, e a mesma anotação serve
para decidir agora e para olhar para trás depois.

> *Ìtàn* significa "história" em iorubá. As pequenas decisões do dia a dia também
> contam uma.

O projeto está em desenvolvimento e ainda não foi publicado no diretório de
plugins do Obsidian.

## Decida: qual opção vale mais a pena?

A embalagem menor parece mais barata. A loja com o menor preço cobra frete. O
Itan faz essas contas enquanto você anota.

**No mercado,** compare marcas de tamanhos diferentes. Para levar 500 g de café:

| Marca | Preço | Total para 500 g | Por unidade | |
| --- | --- | --- | --- | --- |
| Pilão, 500 g | R$ 18,90 | R$ 18,90 | R$ 0,0378 | **menor custo** |
| Três Corações, 250 g | R$ 10,50 | R$ 21,00 | R$ 0,042 | |

**Na internet,** cole os links e reúna sua cotação em um só lugar. O Itan busca o
título e o preço quando a página permite, e compara já com o frete:

| Loja | Preço | Frete | Final | |
| --- | --- | --- | --- | --- |
| Loja A | R$ 289,99 | R$ 13,76 | R$ 303,75 | |
| Loja B | R$ 299,90 | | R$ 299,90 | **menor preço** |

## Acompanhe: como estão suas metas?

- **Leitura:** registre a página ou o capítulo em que parou e, no fim, o que ficou
  da leitura. A lista separa o que você quer ler, está lendo e já terminou.
  Para o que você quer ler, aponte onde comprar e veja o menor preço da sua cotação.
- **Busca de emprego:** guarde cada candidatura, com o link da vaga e as etapas do
  processo, e veja quais estão em andamento.

## Relembre: o que aconteceu nos últimos meses?

Quanto você gastou, o que leu, a quantas vagas se candidatou. O objetivo do Itan é
juntar tudo isso em um **resumo do período**, sem você precisar anotar nada a
mais. Essa parte ainda está em construção, mas o que você registra hoje já fica
guardado para ela.

E o histórico é seu. Nada fica preso em um aplicativo: tudo é salvo como texto
comum nas suas notas, do jeito que você escreveria à mão:

```markdown
- [x] 500 Café
	- [x] 500 Pilão por R$ 18,90
	- [ ] 250 Três Corações por R$ 10,50

- Livro X, 264 páginas
	- Página 96 em 30/12/2026: trecho LEGAL!
	- Terminei em 14/01/2027: quero reler um dia

- Me candidatei à vaga de [Dev Front-end](https://…) em 31/12/2026
	- Entrevista em 05/01/2027: foi bem
```

Se um dia você deixar o plugin, continua podendo ler tudo.

## O que já existe e o que vem por aí

- [x] Comparação de marcas por total e por unidade
- [x] Cotação de links com preço e frete
- [x] Data da compra separada da data em que a lista foi criada
- [x] Registro de leitura e de candidaturas, separados por situação
- [x] Alternância entre a lista e o texto da nota
- [ ] Sugestões com base no que você já comprou
- [ ] Histórico de preços de cada produto
- [ ] Diário que reúne as atividades de cada dia
- [ ] Resumo dos últimos meses

## Como usar

1. Execute o comando **Nova lista** e escolha um nome e um tipo de lista.
2. Preencha os campos no topo para adicionar itens.
3. Use o botão **Ver como texto** para ver a nota por trás da lista.

O que transforma uma nota em lista é a propriedade `itan`, com o valor
`compras`, `links`, `vagas` ou `leitura`:

```markdown
---
itan: compras
versao: 1
assunto: "mercado"
criada: 2026-12-31
finalizada: 2027-01-02
---
```

As listas podem ficar em qualquer pasta. Linhas que não seguem o formato são
ignoradas pela lista e continuam intactas na nota.

## Instalação manual

1. Baixe este repositório e execute `npm install` e `npm run build`.
2. Copie `main.js`, `manifest.json` e `styles.css` para
   `<seu cofre>/.obsidian/plugins/itan/`.
3. Recarregue o Obsidian e ative **Itan** em
   **Configurações → Plugins da comunidade**.

## Uso da rede

O Itan só acessa a internet quando você cola ou digita o endereço de um link.
Nesse momento ele abre essa página para ler o título e o preço. Nenhum dado das
suas notas é enviado, e não há telemetria.

## Tecnologias

- **TypeScript** em modo estrito
- **React 19** na interface
- **API do Obsidian** para notas, comandos e telas
- **esbuild** para gerar o plugin
- **Vitest** nos testes automatizados
- **ESLint** com as regras oficiais para plugins do Obsidian

O código é dividido em camadas: `src/motor` lê, escreve e edita as notas;
`src/modelos` define cada tipo de lista; `src/ui` desenha a tela; e
`src/obsidian` faz a ligação com o aplicativo.

## Desenvolvimento

```bash
npm install
npm run dev     # recompila a cada mudança
npm test
npm run lint
npm run build
```

## Licença

O código é público, sob a licença
[PolyForm Shield 1.0.0](LICENSE). Você pode usar o Itan, inclusive no trabalho,
estudar o código e adaptá-lo. O que a licença não permite é usá-lo para oferecer
um produto concorrente. O texto em [LICENSE](LICENSE) é o que vale.

Copyright 2026-2027 Diego Paula.
