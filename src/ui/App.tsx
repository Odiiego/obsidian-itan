import { TFile, type App as ObsidianApp } from 'obsidian';
import { lerLayout, type Layout } from '../core/layout';
import { BotaoExcluir } from './BotaoExcluir';
import { ListaLinks } from './ListaLinks';
import {
	Fragment,
	useEffect,
	useMemo,
	useRef,
	useState,
	type SyntheticEvent,
} from 'react';
import { comparar } from '../core/comparar';
import {
	adicionarMarca,
	adicionarProduto,
	alternarProduto,
	editarMarca,
	editarProduto,
	escolherMarca,
	removerMarca,
	removerProduto,
} from '../core/editar';
import { parseLista } from '../core/parser';
import { ehValida } from '../core/quantidade';
import type { Marca, Produto } from '../core/tipos';
import { totalLista } from '../core/total';

const moeda = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
});
const moedaPreciso = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
	minimumFractionDigits: 2,
	maximumFractionDigits: 4,
});
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 });

const precoValido = (texto: string) => {
	if (texto.trim() === '') return false;
	const n = Number(texto.trim().replace(',', '.'));
	return Number.isFinite(n) && n >= 0;
};

function useConteudo(app: ObsidianApp, caminho: string): string | null {
	const [conteudo, setConteudo] = useState<string | null>(null);

	useEffect(() => {
		let ativo = true;

		const ler = () => {
			const arquivo = app.vault.getAbstractFileByPath(caminho);
			if (!(arquivo instanceof TFile)) {
				setConteudo(null);
				return;
			}
			void app.vault.read(arquivo).then((texto) => {
				if (ativo) setConteudo(texto);
			});
		};

		ler();
		const ref = app.vault.on('modify', (f) => {
			if (f.path === caminho) ler();
		});
		const refCriar = app.vault.on('create', (f) => {
			if (f.path === caminho) ler();
		});

		return () => {
			ativo = false;
			app.vault.offref(ref);
			app.vault.offref(refCriar);
		};
	}, [app, caminho]);

	return conteudo;
}

interface ListaInfo {
	caminho: string;
	nome: string;
}

interface SeletorProps {
	listas: ListaInfo[];
	atual: string;
	onSelecionar: (caminho: string) => void;
	onNova: (layout: Layout) => void;
}

interface Props {
	app: ObsidianApp;
	caminho: string;
	listas: ListaInfo[];
	onRenomear: (nome: string) => void;
	onSelecionar: (caminho: string) => void;
	onNova: (layout: Layout) => void;
}

export function App({
	app,
	caminho,
	listas,
	onRenomear,
	onSelecionar,
	onNova,
}: Props) {
	const conteudo = useConteudo(app, caminho);
	const layout: Layout = conteudo === null ? 'compras' : lerLayout(conteudo);
	const produtos = useMemo(
		() =>
			conteudo === null || layout !== 'compras'
				? []
				: parseLista(conteudo),
		[conteudo, layout],
	);
	const total = useMemo(() => totalLista(produtos), [produtos]);
	const titulo = caminho.split('/').pop()?.replace(/\.md$/, '') ?? caminho;

	const editar = (fn: (texto: string) => string) => {
		const arquivo = app.vault.getAbstractFileByPath(caminho);
		if (arquivo instanceof TFile) void app.vault.process(arquivo, fn);
	};

	return (
		<div className="vg-raiz">
			<SeletorListas
				listas={listas}
				atual={caminho}
				onSelecionar={onSelecionar}
				onNova={onNova}
			/>

			{conteudo === null ? (
				<div className="vg-vazio">Carregando a lista…</div>
			) : (
				<Fragment key={caminho}>
					<TituloLista titulo={titulo} onSalvar={onRenomear} />

					{layout === 'links' ? (
						<ListaLinks conteudo={conteudo} editar={editar} />
					) : (
						<>
							<div className="vg-total">
								<span className="vg-total-rotulo">Total</span>
								<span className="vg-total-valor">
									{moeda.format(total)}
								</span>
							</div>

							<FormProduto
								onEnviar={(qtd, nome) =>
									editar((t) =>
										adicionarProduto(t, qtd, nome),
									)
								}
							/>

							{produtos.length === 0 && (
								<div className="vg-vazio">
									Sua lista está vazia. Adicione o primeiro
									item acima.
								</div>
							)}

							<ul className="vg-lista">
								{produtos.map((produto) => (
									<ItemProduto
										key={produto.linha}
										produto={produto}
										onProduto={(marcado) =>
											editar((t) =>
												alternarProduto(
													t,
													produto,
													marcado,
												),
											)
										}
										onMarca={(linha) =>
											editar((t) =>
												escolherMarca(
													t,
													produto,
													linha,
												),
											)
										}
										onAdicionarMarca={(nome, qtd, preco) =>
											editar((t) =>
												adicionarMarca(
													t,
													produto,
													nome,
													qtd,
													preco,
												),
											)
										}
										onEditarProduto={(qtd, nome) =>
											editar((t) =>
												editarProduto(
													t,
													produto,
													qtd,
													nome,
												),
											)
										}
										onExcluirProduto={() =>
											editar((t) =>
												removerProduto(t, produto),
											)
										}
										onEditarMarca={(
											marca,
											nome,
											qtd,
											preco,
										) =>
											editar((t) =>
												editarMarca(
													t,
													marca,
													nome,
													qtd,
													preco,
												),
											)
										}
										onExcluirMarca={(marca) =>
											editar((t) =>
												removerMarca(t, marca),
											)
										}
									/>
								))}
							</ul>
						</>
					)}
				</Fragment>
			)}
		</div>
	);
}

interface SeletorProps {
	listas: ListaInfo[];
	atual: string;
	onSelecionar: (caminho: string) => void;
	onNova: (layout: Layout) => void;
}

function SeletorListas({ listas, atual, onSelecionar, onNova }: SeletorProps) {
	return (
		<div className="vg-seletor">
			<select
				className="dropdown vg-seletor-lista"
				value={atual}
				onChange={(e) => onSelecionar(e.target.value)}
			>
				{!listas.some((l) => l.caminho === atual) && (
					<option value={atual}>(lista indisponível)</option>
				)}
				{listas.map((l) => (
					<option key={l.caminho} value={l.caminho}>
						{l.nome}
					</option>
				))}
			</select>
			<button
				className="vg-botao-nova"
				onClick={() => onNova('compras')}
				title="Nova lista de compras (produtos e marcas)"
			>
				+ Compras
			</button>
			<button
				className="vg-botao-nova"
				onClick={() => onNova('links')}
				title="Nova lista de links salvos"
			>
				+ Links
			</button>
		</div>
	);
}

function TituloLista({
	titulo,
	onSalvar,
}: {
	titulo: string;
	onSalvar: (t: string) => void;
}) {
	const [editando, setEditando] = useState(false);
	const [rascunho, setRascunho] = useState(titulo);
	const encerrado = useRef(false);

	const abrir = () => {
		encerrado.current = false;
		setRascunho(titulo);
		setEditando(true);
	};

	const encerrar = (salvar: boolean) => {
		if (encerrado.current) return;
		encerrado.current = true;
		setEditando(false);
		const novo = rascunho.trim();
		if (salvar && novo !== '' && novo !== titulo) onSalvar(novo);
	};

	if (!editando) {
		return (
			<h1
				className="vg-titulo"
				tabIndex={0}
				title="Clique para renomear"
				onClick={abrir}
				onKeyDown={(e) => {
					if (e.key === 'Enter') abrir();
				}}
			>
				{titulo}
			</h1>
		);
	}

	return (
		<input
			className="vg-titulo-input"
			autoFocus
			spellCheck={false}
			value={rascunho}
			onFocus={(e) => e.target.select()}
			onChange={(e) => setRascunho(e.target.value)}
			onBlur={() => encerrar(true)}
			onKeyDown={(e) => {
				if (e.key === 'Enter') encerrar(true);
				if (e.key === 'Escape') encerrar(false);
			}}
		/>
	);
}

interface FormProdutoProps {
	inicial?: { qtd: string; nome: string };
	onEnviar: (qtd: string, nome: string) => void;
	onCancelar?: () => void;
}

function FormProduto({ inicial, onEnviar, onCancelar }: FormProdutoProps) {
	const [qtd, setQtd] = useState(inicial?.qtd ?? '1');
	const [nome, setNome] = useState(inicial?.nome ?? '');
	const qtdRef = useRef<HTMLInputElement>(null);
	const editando = onCancelar !== undefined;
	const valido = ehValida(qtd) && nome.trim() !== '';

	const enviar = (e: SyntheticEvent) => {
		e.preventDefault();
		if (!valido) return;
		onEnviar(qtd, nome);
		if (!editando) {
			setQtd('1');
			setNome('');
			qtdRef.current?.focus();
		}
	};

	return (
		<form
			className="vg-form"
			onSubmit={enviar}
			onKeyDown={(e) => {
				if (e.key === 'Escape') onCancelar?.();
			}}
		>
			<input
				ref={qtdRef}
				className="vg-input-qtd"
				autoFocus={editando}
				value={qtd}
				placeholder="Qtd"
				inputMode="decimal"
				onFocus={(e) => e.target.select()}
				onChange={(e) => setQtd(e.target.value)}
			/>
			<input
				className="vg-input-nome"
				value={nome}
				placeholder="Produto"
				onChange={(e) => setNome(e.target.value)}
			/>
			<button
				type="submit"
				className="mod-cta"
				disabled={!valido}
				title={editando ? 'Salvar' : 'Adicionar'}
			>
				{editando ? '✓' : '+'}
			</button>
			{editando && (
				<button type="button" title="Cancelar" onClick={onCancelar}>
					✕
				</button>
			)}
		</form>
	);
}

interface FormMarcaProps {
	inicial?: { nome: string; qtd: string; preco: string };
	onEnviar: (nome: string, qtd: string, preco: string) => void;
	onCancelar?: () => void;
}

function FormMarca({ inicial, onEnviar, onCancelar }: FormMarcaProps) {
	const [nome, setNome] = useState(inicial?.nome ?? '');
	const [qtd, setQtd] = useState(inicial?.qtd ?? '');
	const [preco, setPreco] = useState(inicial?.preco ?? '');
	const nomeRef = useRef<HTMLInputElement>(null);
	const editando = onCancelar !== undefined;
	const valido = nome.trim() !== '' && ehValida(qtd) && precoValido(preco);

	const enviar = (e: SyntheticEvent) => {
		e.preventDefault();
		if (!valido) return;
		onEnviar(nome, qtd, preco);
		if (!editando) {
			setNome('');
			setQtd('');
			setPreco('');
			nomeRef.current?.focus();
		}
	};

	return (
		<form
			className="vg-form vg-form-marca"
			onSubmit={enviar}
			onKeyDown={(e) => {
				if (e.key === 'Escape') onCancelar?.();
			}}
		>
			<input
				ref={nomeRef}
				className="vg-input-nome"
				autoFocus
				value={nome}
				placeholder="Marca"
				onFocus={(e) => e.target.select()}
				onChange={(e) => setNome(e.target.value)}
			/>
			<input
				className="vg-input-qtd"
				value={qtd}
				placeholder="Qtd (12*30)"
				onChange={(e) => setQtd(e.target.value)}
			/>
			<input
				className="vg-input-preco"
				value={preco}
				placeholder="Preço"
				inputMode="decimal"
				onChange={(e) => setPreco(e.target.value)}
			/>
			<button
				type="submit"
				disabled={!valido}
				title={editando ? 'Salvar' : 'Adicionar'}
			>
				{editando ? '✓' : '+'}
			</button>
			{editando && (
				<button type="button" title="Cancelar" onClick={onCancelar}>
					✕
				</button>
			)}
		</form>
	);
}

interface ItemProps {
	produto: Produto;
	onProduto: (marcado: boolean) => void;
	onMarca: (linha: number | null) => void;
	onAdicionarMarca: (nome: string, qtd: string, preco: string) => void;
	onEditarProduto: (qtd: string, nome: string) => void;
	onExcluirProduto: () => void;
	onEditarMarca: (
		marca: Marca,
		nome: string,
		qtd: string,
		preco: string,
	) => void;
	onExcluirMarca: (marca: Marca) => void;
}

function ItemProduto({
	produto,
	onProduto,
	onMarca,
	onAdicionarMarca,
	onEditarProduto,
	onExcluirProduto,
	onEditarMarca,
	onExcluirMarca,
}: ItemProps) {
	const resultado = useMemo(() => comparar(produto), [produto]);
	const [formAberto, setFormAberto] = useState(false);
	const [editandoProduto, setEditandoProduto] = useState(false);
	const [marcaEditando, setMarcaEditando] = useState<number | null>(null);

	return (
		<li className="vg-produto">
			{editandoProduto ? (
				<FormProduto
					inicial={{
						qtd: produto.qtdTexto ?? String(produto.qtd),
						nome: produto.nome,
					}}
					onEnviar={(qtd, nome) => {
						onEditarProduto(qtd, nome);
						setEditandoProduto(false);
					}}
					onCancelar={() => setEditandoProduto(false)}
				/>
			) : (
				<div className="vg-cabecalho">
					<div className="vg-linha-produto">
						<input
							type="checkbox"
							checked={produto.selecionado}
							onChange={(e) => onProduto(e.target.checked)}
						/>
						<span
							className="vg-texto"
							title="Duplo clique para editar"
							onDoubleClick={() => setEditandoProduto(true)}
						>
							<span className="vg-qtd">
								{numero.format(produto.qtd)}
							</span>
							<span className="vg-nome">{produto.nome}</span>
						</span>
					</div>
					<div className="vg-acoes">
						<button
							className="vg-botao-marca"
							onClick={() => setFormAberto(!formAberto)}
						>
							{formAberto ? 'Fechar' : '+ marca'}
						</button>
						<BotaoExcluir onConfirmar={onExcluirProduto} />
					</div>
				</div>
			)}

			{resultado.marcas.length > 0 && (
				<ul className="vg-marcas">
					{resultado.marcas.map((marca) => {
						if (marcaEditando === marca.linha) {
							return (
								<li key={marca.linha} className="vg-marca">
									<FormMarca
										inicial={{
											nome: marca.nome,
											qtd:
												marca.qtdTexto ??
												String(marca.qtd),
											preco: String(marca.preco),
										}}
										onEnviar={(nome, qtd, preco) => {
											onEditarMarca(
												marca,
												nome,
												qtd,
												preco,
											);
											setMarcaEditando(null);
										}}
										onCancelar={() =>
											setMarcaEditando(null)
										}
									/>
								</li>
							);
						}

						const menorCusto = resultado.menorCustoTotal.includes(
							marca.linha,
						);
						const menorUnidade =
							resultado.menorPrecoPorUnidade.includes(
								marca.linha,
							);
						return (
							<li key={marca.linha} className="vg-marca">
								<div className="vg-linha-marca">
									<input
										type="checkbox"
										checked={marca.selecionado}
										onChange={() =>
											onMarca(
												marca.selecionado
													? null
													: marca.linha,
											)
										}
									/>
									<span
										className="vg-texto vg-texto-marca"
										title="Duplo clique para editar"
										onDoubleClick={() =>
											setMarcaEditando(marca.linha)
										}
									>
										<span className="vg-nome">
											{marca.nome}
										</span>
										<span className="vg-detalhe">
											{numero.format(marca.qtd)} por{' '}
											{moeda.format(marca.preco)}
										</span>
									</span>
									<BotaoExcluir
										onConfirmar={() =>
											onExcluirMarca(marca)
										}
									/>
								</div>
								<div className="vg-indicadores">
									<span>
										{moedaPreciso.format(
											marca.precoPorUnidade,
										)}{' '}
										/ un
									</span>
									<span>
										custo {moeda.format(marca.custoTotal)}
									</span>
									{menorCusto && (
										<span className="vg-selo">
											menor custo
										</span>
									)}
									{menorUnidade && (
										<span className="vg-selo">
											melhor por un
										</span>
									)}
								</div>
							</li>
						);
					})}
				</ul>
			)}

			{formAberto && <FormMarca onEnviar={onAdicionarMarca} />}
		</li>
	);
}
