import { arredondar } from './numeros';
import { lerCampos } from './parser';

export interface ItemLink {
	linha: number;
	selecionado: boolean;
	titulo: string;
	url: string;
	preco: number | null;
	frete: number | null; // vazio = sem frete (conta como 0); 0 = "frete grátis" explícito
	visto: string | null;
}

export interface DadosLink {
	titulo: string;
	url: string;
	preco: string;
	frete: string;
}

const LINHA_LINK = /^\s*- \[( |x|X)\] \[(.*?)\]\((\S+?)\)\s*(?:\((.*)\))?\s*$/;
const PREFIXO = /^(\s*- \[[ xX]\] )/;

function lerNumero(texto: string | undefined): number | null {
	if (!texto) return null;
	const n = Number(texto.replace(',', '.'));
	return Number.isFinite(n) && n >= 0 ? n : null;
}

export function urlValida(texto: string): boolean {
	try {
		const u = new URL(texto.trim());
		return u.protocol === 'http:' || u.protocol === 'https:';
	} catch {
		return false;
	}
}

export function dominio(url: string): string {
	try {
		return new URL(url.trim()).hostname.replace(/^www\./, '');
	} catch {
		return url.trim();
	}
}

const dois = (n: number) => String(n).padStart(2, '0');

export function agora(data = new Date()): string {
	const dia = `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
	return `${dia} ${dois(data.getHours())}:${dois(data.getMinutes())}`;
}

export function haQuanto(visto: string, ref = new Date()): string {
	const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/.exec(
		visto.trim(),
	);
	if (!m) return visto;
	const data = new Date(
		Number(m[1]),
		Number(m[2]) - 1,
		Number(m[3]),
		Number(m[4] ?? 0),
		Number(m[5] ?? 0),
	);
	const min = Math.floor((ref.getTime() - data.getTime()) / 60000);
	if (min < 1) return 'agora';
	if (min < 60) return `há ${min} min`;
	const horas = Math.floor(min / 60);
	if (horas < 24) return `há ${horas} h`;
	const dias = Math.floor(horas / 24);
	if (dias < 30) return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
	const meses = Math.floor(dias / 30);
	if (meses >= 12) return 'há mais de um ano';
	return meses === 1 ? 'há 1 mês' : `há ${meses} meses`;
}

export function parseLinks(conteudo: string): ItemLink[] {
	const itens: ItemLink[] = [];
	conteudo.split('\n').forEach((bruto, i) => {
		const m = LINHA_LINK.exec(bruto.replace(/\r$/, ''));
		if (!m) return;
		const campos = lerCampos(m[4] ?? '');
		itens.push({
			linha: i,
			selecionado: (m[1] ?? ' ').toLowerCase() === 'x',
			titulo: m[2] ?? '',
			url: m[3] ?? '',
			preco: lerNumero(campos.preco),
			frete: lerNumero(campos.frete),
			visto: campos.visto ?? null,
		});
	});
	return itens;
}

export function custoItem(item: ItemLink, comFrete: boolean): number | null {
	if (item.preco === null) return null;
	return arredondar(item.preco + (comFrete ? (item.frete ?? 0) : 0), 2);
}

export function totalLinks(itens: ItemLink[], comFrete: boolean): number {
	const soma = itens.reduce(
		(acc, item) =>
			item.selecionado ? acc + (custoItem(item, comFrete) ?? 0) : acc,
		0,
	);
	return arredondar(soma, 2);
}

// colchetes quebrariam o link, parênteses e espaços quebrariam a URL
const limparTitulo = (t: string) =>
	t.replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
const limparUrl = (u: string) =>
	u.trim().replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');

function montar(prefixo: string, d: DadosLink, visto: string): string {
	const campos: string[] = [];
	if (d.preco.trim() !== '') campos.push(`preco:: ${d.preco.trim()}`);
	if (d.frete.trim() !== '') campos.push(`frete:: ${d.frete.trim()}`);
	campos.push(`visto:: ${visto}`);
	const titulo = limparTitulo(d.titulo) || dominio(d.url);
	return `${prefixo}[${titulo}](${limparUrl(d.url)}) (${campos.join(', ')})`;
}

export function adicionarLink(
	conteudo: string,
	dados: DadosLink,
	ref = new Date(),
): string {
	const linha = montar('- [ ] ', dados, agora(ref));
	if (conteudo.trim() === '') return linha + '\n';
	const base = conteudo.endsWith('\n') ? conteudo : conteudo + '\n';
	return base + linha + '\n';
}

export function editarLink(
	conteudo: string,
	item: ItemLink,
	dados: DadosLink,
	ref = new Date(),
): string {
	const linhas = conteudo.split('\n');
	const atual = linhas[item.linha];
	if (atual === undefined) return conteudo;
	const prefixo = PREFIXO.exec(atual)?.[1];
	if (prefixo === undefined) return conteudo;

	const precoMudou = lerNumero(dados.preco.replace(',', '.')) !== item.preco;
	const visto = precoMudou || !item.visto ? agora(ref) : item.visto;
	const fim = atual.endsWith('\r') ? '\r' : '';
	linhas[item.linha] = montar(prefixo, dados, visto) + fim;
	return linhas.join('\n');
}

export function alternarLinha(
	conteudo: string,
	linha: number,
	marcado: boolean,
): string {
	const linhas = conteudo.split('\n');
	const atual = linhas[linha];
	if (atual === undefined) return conteudo;
	linhas[linha] = atual.replace(/\[( |x|X)\]/, marcado ? '[x]' : '[ ]');
	return linhas.join('\n');
}
