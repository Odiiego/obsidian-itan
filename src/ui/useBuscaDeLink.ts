import { useRef, useState } from 'react';
import type { Metadados } from '../core/metadados';
import { escreverDinheiro } from '../motor/dinheiro';
import type { Campos } from '../motor/frase';
import { chaveDoEndereco, enderecoValido, type Rascunho } from '../motor/rascunho';

export type BuscarMetadados = (url: string) => Promise<Metadados>;

const SEM_DADOS =
	'Os dados desta página não estão disponíveis. Preencha o que quiser e salve normalmente.';
const SEM_PRECO =
	'O preço não está disponível nesta página. Se quiser, preencha e salve.';
const SEM_TITULO =
	'O título não está disponível nesta página. Se quiser, preencha e salve.';

interface Opcoes {
	campos: Campos;
	rascunho: { readonly current: Rascunho };
	mudar: (novo: Rascunho) => void;
	buscar: BuscarMetadados;
}

/** Preenche título e preço a partir do endereço, uma vez para cada endereço. */
export function useBuscaDeLink({ campos, rascunho, mudar, buscar }: Opcoes) {
	const campo = Object.keys(campos).find((n) => campos[n]?.tipo === 'link');
	const chave = campo ? chaveDoEndereco(campo) : '';
	const endereco = () => (rascunho.current[chave] ?? '').trim();
	const vazio = (nome: string) =>
		nome in campos && !rascunho.current[nome]?.trim();

	const jaBuscado = useRef(endereco());
	const emCurso = useRef<Promise<string> | null>(null);
	/** O que veio da busca, para não sobrar no link seguinte. */
	const automaticos = useRef<Rascunho>({});
	const [buscando, setBuscando] = useState(false);

	const executar = async (url: string): Promise<string> => {
		const { titulo, preco } = await buscar(url).catch(() => ({
			titulo: null,
			preco: null,
		}));
		// a pessoa trocou o endereço enquanto a página carregava
		if (!campo || endereco() !== url) return '';

		const novo = { ...rascunho.current };
		if (vazio(campo) && titulo) {
			novo[campo] = titulo;
			automaticos.current[campo] = titulo;
		}
		if (vazio('preco') && preco !== null) {
			novo.preco = escreverDinheiro(preco).replace('R$ ', '');
			automaticos.current.preco = novo.preco;
		}
		mudar(novo);

		const faltaTitulo = vazio(campo);
		const faltaPreco = vazio('preco');
		if (titulo === null && preco === null) return SEM_DADOS;
		if (faltaTitulo) return SEM_TITULO;
		return faltaPreco ? SEM_PRECO : '';
	};

	const limparAutomaticos = () => {
		const novo = { ...rascunho.current };
		for (const [nome, valor] of Object.entries(automaticos.current)) {
			if (novo[nome] === valor) novo[nome] = '';
		}
		automaticos.current = {};
		mudar(novo);
	};

	/** Devolve a busca em andamento, ou null se não há o que buscar. */
	const completar = (): Promise<string> | null => {
		const url = endereco();
		if (jaBuscado.current === url) return emCurso.current;
		if (!campo || !enderecoValido(url)) return null;
		limparAutomaticos();
		if (!vazio(campo) && !vazio('preco')) return null;

		jaBuscado.current = url;
		setBuscando(true);
		const busca = executar(url).finally(() => {
			if (emCurso.current !== busca) return;
			emCurso.current = null;
			setBuscando(false);
		});
		emCurso.current = busca;
		return busca;
	};

	return { chave, buscando, completar };
}
