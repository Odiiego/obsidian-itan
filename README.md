# Itan

**Listas que viram histórico no Obsidian.** Você completa uma frase e ela fica
gravada na sua nota como texto comum, legível mesmo sem o plugin.

> *Ìtàn* significa "história" em iorubá.

```markdown
- [x] 500 Café
	- [x] 500 Pilão por R$ 18,90
	- [ ] 250 Três Corações por R$ 10,50
```

O Itan está em desenvolvimento e ainda não foi publicado no diretório de plugins
do Obsidian.

## O que ele faz

| Tipo de lista | Para quê | Exemplo do que fica na nota |
| --- | --- | --- |
| **Compras** | Comparar marcas pelo total e pelo custo por unidade | `500 Pilão por R$ 18,90` |
| **Links** | Juntar opções de um produto, com preço e frete | `[Loja A](https://…) por R$ 289,99, com frete de R$ 13,76` |
| **Vagas** | Acompanhar candidaturas e suas etapas | `Me candidatei à vaga de [Dev](https://…) em 31/12/2026` |
| **Leitura** | Registrar o avanço e o que você achou | `Página 96 em 30/12/2026: trecho LEGAL!` |

- As listas ficam em qualquer pasta e abrem direto na tela do Itan.
- Dá para alternar entre a lista e o texto a qualquer momento.
- Linhas que não seguem o formato são ignoradas pela lista e continuam intactas
  na nota.

## Como usar

1. Execute o comando **Nova lista** e escolha um nome e um tipo de lista.
2. Complete a frase no topo para adicionar itens.
3. Use o botão **Ver como texto** para ver a nota por trás da lista.

O que transforma uma nota em lista é a propriedade `itan`, com o valor
`compras`, `links`, `vagas` ou `leitura`:

```markdown
---
itan: compras
versao: 1
assunto: "mercado"
data: 2026-12-31
---
```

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

O código é dividido em camadas: `src/motor` lê, escreve e edita as frases;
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
