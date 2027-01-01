# Itan

Listas que viram histórico no Obsidian. Você completa uma frase e ela fica
gravada na sua nota como texto comum, legível mesmo sem o plugin.

*Ìtàn* significa "história" em iorubá.

## Como usar

1. Execute o comando **Nova lista** e escolha um nome e um tipo de lista.
2. Complete a frase no topo para adicionar itens.
3. Use o botão **Ver como texto** para ver a nota por trás da lista.

Qualquer nota com a propriedade `itan` abre como lista, em qualquer pasta:

```markdown
---
itan: compras
versao: 1
assunto: "mercado"
data: 2026-12-31
---
- [x] 500 Café
	- [x] 500 Pilão por R$ 18,90
	- [ ] 250 Três Corações por R$ 10,50
```

Tipos de lista: `compras`, `links`, `vagas` e `leitura`. Linhas que não seguem o
formato são ignoradas pela lista e continuam intactas na nota.

## Uso da rede

O Itan só acessa a internet quando você cola ou digita o endereço de um link.
Nesse momento ele abre essa página para ler o título e o preço. Nenhum dado das suas notas é enviado.

## Desenvolvimento

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```
