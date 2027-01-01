import {
	Modal,
	normalizePath,
	Notice,
	Setting,
	type App,
	type TFolder,
} from 'obsidian';
import { hoje } from '../core/datas';
import { nomeDeArquivo } from '../core/nomes';
import { buscarModelo, compras, modelos } from '../modelos';
import { novaNota } from '../motor/propriedades';
import { verComoLista } from './alternar';

/** Pergunta nome e tipo e cria a nota na pasta escolhida pela pessoa. */
export class NovaListaModal extends Modal {
	private nome = '';
	private modelo: string = compras.id;

	constructor(
		app: App,
		private readonly pasta?: TFolder,
	) {
		super(app);
	}

	onOpen() {
		this.setTitle('Nova lista');
		new Setting(this.contentEl).setName('Nome').addText((campo) => {
			campo.onChange((v) => (this.nome = v));
			campo.inputEl.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' && !e.isComposing) void this.criar();
			});
		});
		new Setting(this.contentEl).setName('Tipo de lista').addDropdown((lista) => {
			for (const m of modelos) lista.addOption(m.id, m.nome);
			lista.setValue(this.modelo).onChange((v) => (this.modelo = v));
		});
		new Setting(this.contentEl).addButton((botao) =>
			botao
				.setButtonText('Criar')
				.setCta()
				.onClick(() => void this.criar()),
		);
	}

	onClose() {
		this.contentEl.empty();
	}

	private async criar() {
		const nome = nomeDeArquivo(this.nome);
		const modelo = buscarModelo(this.modelo);
		if (nome === '' || !modelo) {
			new Notice('Dê um nome para a lista.');
			return;
		}
		// sem pasta escolhida, vale a preferência de "novas notas" do Obsidian
		const origem = this.app.workspace.getActiveFile()?.path ?? '';
		const pasta =
			this.pasta ?? this.app.fileManager.getNewFileParent(origem);
		const caminho = normalizePath(`${pasta.path}/${nome}.md`);
		if (this.app.vault.getAbstractFileByPath(caminho)) {
			new Notice('Já existe uma nota com esse nome.');
			return;
		}

		try {
			const dados = modelo.data === 'lista' ? { data: hoje() } : {};
			await this.app.vault.create(caminho, novaNota(modelo, dados));
			this.close();
			await verComoLista(this.app.workspace.getLeaf('tab'), caminho);
		} catch {
			new Notice('Não foi possível criar a lista.');
		}
	}
}
