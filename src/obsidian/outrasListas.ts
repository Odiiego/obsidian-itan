import { normalizePath, TFile, type App } from 'obsidian';
import { nomeDeArquivo } from '../core/nomes';
import { links } from '../modelos';
import { conversores, type Referencia } from '../motor/campos';
import { apontarProduto } from '../motor/ligacao';
import { lerItens } from '../motor/lista';
import { MARCADOR, modeloDaNota, novaNota } from '../motor/propriedades';
import type { Destino, OutrasListas } from '../ui/outrasListas';

/** Lê e edita outras listas a pedido da que está em "origem". */
export function criarOutrasListas(
	app: App,
	origem: () => string,
): OutrasListas {
	const { vault, metadataCache, workspace } = app;

	const arquivoEm = (caminho: string): TFile => {
		const arquivo = vault.getAbstractFileByPath(caminho);
		if (arquivo instanceof TFile) return arquivo;
		throw new Error('Essa lista não existe mais.');
	};

	const obterDestino = async (destino: Destino): Promise<TFile> => {
		if ('caminho' in destino) return arquivoEm(destino.caminho);
		const nome = nomeDeArquivo(destino.nomeDaNova);
		if (nome === '') throw new Error('Dê um nome para a nova lista.');
		const pasta = app.fileManager.getNewFileParent(origem());
		const caminho = normalizePath(`${pasta.path}/${nome}.md`);
		if (vault.getAbstractFileByPath(caminho)) {
			throw new Error('Já existe uma nota com esse nome.');
		}
		return vault.create(caminho, novaNota(links));
	};

	return {
		listar: (modelo) =>
			vault
				.getMarkdownFiles()
				.filter(
					(f) =>
						metadataCache.getFileCache(f)?.frontmatter?.[
							MARCADOR
						] === modelo,
				)
				.map((f) => ({ caminho: f.path, nome: f.basename }))
				.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),

		async lerItens(caminho) {
			const conteudo = await vault.read(arquivoEm(caminho));
			const modelo = modeloDaNota(conteudo);
			return modelo ? lerItens(conteudo, modelo) : [];
		},

		async buscar({ nota, id }) {
			const arquivo = metadataCache.getFirstLinkpathDest(nota, origem());
			if (!arquivo) return null;
			const conteudo = await vault.cachedRead(arquivo);
			const modelo = modeloDaNota(conteudo);
			if (!modelo) return null;
			for (const item of lerItens(conteudo, modelo)) {
				const sub = item.subitens.find((s) => s.id === id) ?? null;
				if (item.id === id || sub) {
					return modelo.apresentar?.(item, sub) ?? null;
				}
			}
			return null;
		},

		async apontarProduto(destino, nome, linha): Promise<Referencia> {
			const arquivo = await obterDestino(destino);
			const nota = metadataCache.fileToLinktext(arquivo, origem(), true);
			// confere antes de mexer na outra nota
			if (conversores.referencia.escrever({ nota, id: 'x' }) === null) {
				throw new Error('O nome dessa lista não permite criar um link.');
			}
			let id = '';
			await vault.process(arquivo, (conteudo) => {
				const feito = apontarProduto(conteudo, nome, linha);
				if (!feito) {
					throw new Error('Essa lista mudou. Escolha o item de novo.');
				}
				id = feito.id;
				return feito.conteudo;
			});
			return { nota, id };
		},

		abrir({ nota }) {
			void workspace.openLinkText(nota, origem());
		},

		observar(aoMudar) {
			const refs = [
				vault.on('modify', aoMudar),
				vault.on('delete', aoMudar),
				vault.on('rename', aoMudar),
			];
			return () => refs.forEach((r) => vault.offref(r));
		},
	};
}
