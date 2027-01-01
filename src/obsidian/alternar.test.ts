import type { App, Plugin, ViewState } from 'obsidian';
import { beforeAll, expect, it, vi } from 'vitest';

const falso = vi.hoisted(() => {
	class TFile {
		constructor(readonly path: string) {}
	}
	class FileView {}
	class MarkdownView extends FileView {
		file: TFile | null = null;
		botoes = 0;
		addAction() {
			this.botoes++;
			return { remove: () => this.botoes-- };
		}
	}
	class WorkspaceLeaf {
		estado: ViewState = { type: 'empty' };
		view = new MarkdownView();
		async setViewState(estado: ViewState) {
			this.estado = estado;
			return Promise.resolve();
		}
		getViewState() {
			return this.estado;
		}
	}
	return { TFile, FileView, MarkdownView, WorkspaceLeaf };
});
vi.mock('obsidian', () => falso);

const { abrirListasDireto, verComoLista, verComoTexto, VIEW_LISTA } =
	await import('./alternar');

const marcadores: Record<string, unknown> = {
	'compras.md': 'compras',
	'outra.md': 'links',
	'comum.md': undefined,
	'estranha.md': 'inexistente',
};
const app = {
	vault: { getAbstractFileByPath: (p: string) => new falso.TFile(p) },
	metadataCache: {
		getFileCache: (f: { path: string }) => ({
			frontmatter: { itan: marcadores[f.path] },
		}),
	},
} as unknown as App;

let desfazer = () => {};
beforeAll(() => {
	abrirListasDireto({
		app,
		register: (fn: () => void) => (desfazer = fn),
	} as unknown as Plugin);
});

type Leaf = Parameters<typeof verComoTexto>[0];
const novaAba = () => new falso.WorkspaceLeaf();
const abrir = (aba: InstanceType<typeof falso.WorkspaceLeaf>, file: string) =>
	aba.setViewState({ type: 'markdown', state: { file } });

it('abre como lista só as notas com modelo conhecido', async () => {
	const aba = novaAba();
	await abrir(aba, 'compras.md');
	expect(aba.estado).toMatchObject({
		type: VIEW_LISTA,
		state: { file: 'compras.md' },
	});
	for (const nota of ['comum.md', 'estranha.md']) {
		await abrir(aba, nota);
		expect(aba.estado.type).toBe('markdown');
	}
});

it('respeita a escolha de ver o texto até trocar de nota', async () => {
	const aba = novaAba();
	await abrir(aba, 'compras.md');
	await verComoTexto(aba as unknown as Leaf);
	expect(aba.estado.type).toBe('markdown');
	expect(aba.view.botoes).toBe(1);
	await abrir(aba, 'compras.md');
	expect(aba.estado.type).toBe('markdown');

	await abrir(aba, 'outra.md');
	expect(aba.estado.type).toBe(VIEW_LISTA);
	expect(aba.view.botoes).toBe(0);
});

it('volta do texto para a lista', async () => {
	const aba = novaAba();
	await abrir(aba, 'compras.md');
	await verComoTexto(aba as unknown as Leaf);
	await verComoLista(aba as unknown as Leaf, 'compras.md');
	expect(aba.estado.type).toBe(VIEW_LISTA);
	expect(aba.view.botoes).toBe(0);
});

it('desativar o plugin devolve o comportamento original', async () => {
	desfazer();
	const aba = novaAba();
	await abrir(aba, 'compras.md');
	expect(aba.estado.type).toBe('markdown');
});
