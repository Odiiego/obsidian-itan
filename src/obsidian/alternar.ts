import { around } from 'monkey-around';
import {
	FileView,
	MarkdownView,
	TFile,
	WorkspaceLeaf,
	type App,
	type Plugin,
	type ViewState,
} from 'obsidian';
import { buscarModelo } from '../modelos';
import { MARCADOR } from '../motor/propriedades';

export const VIEW_LISTA = 'itan-lista';

/** Abas em que a pessoa pediu para ver o texto de uma lista. */
const emTexto = new WeakMap<WorkspaceLeaf, { path: string; botao?: Element }>();

export function ehLista(app: App, path: unknown): boolean {
	if (typeof path !== 'string') return false;
	const arquivo = app.vault.getAbstractFileByPath(path);
	if (!(arquivo instanceof TFile)) return false;
	const marcador: unknown =
		app.metadataCache.getFileCache(arquivo)?.frontmatter?.[MARCADOR];
	return typeof marcador === 'string' && buscarModelo(marcador) !== null;
}

export async function verComoLista(leaf: WorkspaceLeaf, path: string) {
	emTexto.get(leaf)?.botao?.remove();
	emTexto.delete(leaf);
	await leaf.setViewState({
		type: VIEW_LISTA,
		state: { file: path },
		active: true,
	});
}

export async function verComoTexto(leaf: WorkspaceLeaf) {
	const path = leaf.getViewState().state?.file;
	if (typeof path !== 'string') return;
	emTexto.set(leaf, { path });
	await leaf.setViewState({
		type: 'markdown',
		state: { file: path },
		active: true,
	});
	const { view } = leaf;
	if (!(view instanceof MarkdownView)) return;
	const botao = view.addAction('list-checks', 'Ver como lista', () => {
		void verComoLista(leaf, view.file?.path ?? path);
	});
	emTexto.set(leaf, { path, botao });
}

/**
 * Faz as notas com modelo abrirem como lista. O Obsidian não oferece um gancho
 * para escolher a view de um .md, então interceptamos a troca de view.
 */
export function abrirListasDireto(plugin: Plugin) {
	const { app } = plugin;
	plugin.register(
		around(WorkspaceLeaf.prototype, {
			setViewState(original) {
				return function (
					this: WorkspaceLeaf,
					estado: ViewState,
					efemero?: unknown,
				) {
					const path = estado.state?.file;
					if (estado.type === 'markdown') {
						const texto = emTexto.get(this);
						if (texto && texto.path !== path) {
							texto.botao?.remove();
							emTexto.delete(this);
						}
						if (!emTexto.has(this) && ehLista(app, path)) {
							return original.call(
								this,
								{
									...estado,
									type: VIEW_LISTA,
									state: { file: path },
								},
								efemero,
							);
						}
					}
					return original.call(this, estado, efemero);
				};
			},
		}),
	);
}

/** Comando: troca a visão da aba ativa, se ela mostra uma lista. */
export function alternarVisao(app: App, soChecar: boolean): boolean {
	const view = app.workspace.getActiveViewOfType(FileView);
	const path = view?.file?.path;
	if (!view || !path) return false;
	const naLista = view.getViewType() === VIEW_LISTA;
	if (!naLista && !ehLista(app, path)) return false;
	if (!soChecar) {
		void (naLista ? verComoTexto(view.leaf) : verComoLista(view.leaf, path));
	}
	return true;
}
