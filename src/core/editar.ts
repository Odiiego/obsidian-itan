import type { Produto } from './tipos';

function trocarCheckbox(linhas: string[], i: number, marcado: boolean): void {
	const atual = linhas[i];
	if (atual === undefined) return;
	linhas[i] = atual.replace(/\[( |x|X)\]/, marcado ? '[x]' : '[ ]');
}

export function alternarProduto(
	conteudo: string,
	produto: Produto,
	marcado: boolean,
): string {
	const linhas = conteudo.split('\n');
	trocarCheckbox(linhas, produto.linha, marcado);
	return linhas.join('\n');
}

export function escolherMarca(
	conteudo: string,
	produto: Produto,
	linhaEscolhida: number | null,
): string {
	const linhas = conteudo.split('\n');
	for (const marca of produto.marcas) {
		trocarCheckbox(linhas, marca.linha, marca.linha === linhaEscolhida);
	}
	return linhas.join('\n');
}

// parênteses no nome quebrariam a leitura de "nome (campos)"
const limparNome = (nome: string) => nome.replace(/[()]/g, '').trim();

export function adicionarProduto(
	conteudo: string,
	qtd: string,
	nome: string,
): string {
	const linha = `- [ ] ${qtd.trim()} ${nome.trim()}`;
	if (conteudo.trim() === '') return linha + '\n';
	const base = conteudo.endsWith('\n') ? conteudo : conteudo + '\n';
	return base + linha + '\n';
}

export function adicionarMarca(
	conteudo: string,
	produto: Produto,
	nome: string,
	qtd: string,
	preco: string,
): string {
	const linhas = conteudo.split('\n');
	const ultima = produto.marcas.reduce(
		(max, m) => Math.max(max, m.linha),
		produto.linha,
	);
	const nova = `\t- [ ] ${limparNome(nome)} (qtd:: ${qtd.trim()}, preco:: ${preco.trim()})`;
	linhas.splice(ultima + 1, 0, nova);
	return linhas.join('\n');
}

const PREFIXO = /^(\s*- \[[ xX]\] )/;
const FILHO = /^\s+- \[[ xX]\] /;

function reescrever(
	conteudo: string,
	i: number,
	montar: (prefixo: string) => string,
): string {
	const linhas = conteudo.split('\n');
	const atual = linhas[i];
	if (atual === undefined) return conteudo;
	const prefixo = PREFIXO.exec(atual)?.[1];
	if (prefixo === undefined) return conteudo;
	const fim = atual.endsWith('\r') ? '\r' : '';
	linhas[i] = montar(prefixo) + fim;
	return linhas.join('\n');
}

export function editarProduto(
	conteudo: string,
	produto: Produto,
	qtd: string,
	nome: string,
): string {
	return reescrever(
		conteudo,
		produto.linha,
		(p) => `${p}${qtd.trim()} ${nome.trim()}`,
	);
}

export function editarMarca(
	conteudo: string,
	marca: { linha: number },
	nome: string,
	qtd: string,
	preco: string,
): string {
	return reescrever(
		conteudo,
		marca.linha,
		(p) =>
			`${p}${limparNome(nome)} (qtd:: ${qtd.trim()}, preco:: ${preco.trim()})`,
	);
}

export function removerProduto(conteudo: string, produto: Produto): string {
	const linhas = conteudo.split('\n');
	let fim = produto.linha + 1;
	while (fim < linhas.length && FILHO.test(linhas[fim] ?? '')) fim++;
	linhas.splice(produto.linha, fim - produto.linha);
	return linhas.join('\n');
}

export function removerMarca(
	conteudo: string,
	marca: { linha: number },
): string {
	const linhas = conteudo.split('\n');
	linhas.splice(marca.linha, 1);
	return linhas.join('\n');
}
