import { Notice, TextFileView } from 'obsidian';
import { createRoot, type Root } from 'react-dom/client';
import { Tela, type Edicao } from '../ui/Tela';
import { verComoTexto, VIEW_LISTA } from './alternar';
import { buscarMetadados } from './metadados';
import { criarOutrasListas } from './outrasListas';

/** Mostra uma nota com modelo como lista. O Obsidian cuida de ler e salvar. */
export class ListaView extends TextFileView {
	private root: Root | null = null;
	private readonly outras = criarOutrasListas(
		this.app,
		() => this.file?.path ?? '',
	);

	getViewType() {
		return VIEW_LISTA;
	}

	getIcon() {
		return 'list-checks';
	}

	async onOpen() {
		await super.onOpen();
		this.addAction('file-text', 'Ver como texto', () => {
			void verComoTexto(this.leaf);
		});
		this.root = createRoot(this.contentEl);
		this.renderizar();
	}

	async onClose() {
		this.root?.unmount();
		this.root = null;
		await super.onClose();
	}

	getViewData() {
		return this.data;
	}

	setViewData(data: string) {
		this.data = data;
		this.renderizar();
	}

	clear() {
		this.data = '';
	}

	async onRename(file: Parameters<TextFileView['onRename']>[0]) {
		await super.onRename(file);
		this.renderizar();
	}

	private readonly aplicar = (edicao: Edicao): boolean => {
		const nova = edicao(this.data);
		if (nova === null) {
			new Notice('A nota mudou enquanto você editava. Tente de novo.');
			return false;
		}
		this.data = nova;
		this.renderizar();
		// sem espera: a nota em disco é a única fonte de verdade
		this.save().catch(() => {
			new Notice('Não foi possível salvar a nota.');
		});
		return true;
	};

	private renderizar() {
		if (!this.root || !this.file) return;
		this.root.render(
			<Tela
				key={this.file.path}
				titulo={this.file.basename}
				conteudo={this.data}
				aplicar={this.aplicar}
				buscar={buscarMetadados}
				outras={this.outras}
			/>,
		);
	}
}
