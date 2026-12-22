import { useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { removerMarca } from '../core/editar';
import {
	adicionarLink,
	alternarLinha,
	custoItem,
	dominio,
	editarLink,
	haQuanto,
	parseLinks,
	totalLinks,
	urlValida,
	type DadosLink,
	type ItemLink,
} from '../core/links';
import { buscarMetadados } from '../obsidian/metadados';
import { BotaoExcluir } from './BotaoExcluir';

const moeda = new Intl.NumberFormat('pt-BR', {
	style: 'currency',
	currency: 'BRL',
});

const valorValido = (texto: string) => {
	const t = texto.trim();
	if (t === '') return true;
	const n = Number(t.replace(',', '.'));
	return Number.isFinite(n) && n >= 0;
};

interface Props {
	conteudo: string;
	editar: (fn: (texto: string) => string) => void;
}

export function ListaLinks({ conteudo, editar }: Props) {
	const itens = useMemo(() => parseLinks(conteudo), [conteudo]);
	const [comFrete, setComFrete] = useState(true);
	const [editando, setEditando] = useState<number | null>(null);
	const total = useMemo(() => totalLinks(itens, comFrete), [itens, comFrete]);
	const semPreco = itens.filter(
		(i) => i.selecionado && i.preco === null,
	).length;

	return (
		<>
			<div className="vg-total">
				<span className="vg-total-rotulo">Total</span>
				<label className="vg-opcao">
					<input
						type="checkbox"
						checked={comFrete}
						onChange={(e) => setComFrete(e.target.checked)}
					/>
					com frete
				</label>
				<span className="vg-total-valor">{moeda.format(total)}</span>
			</div>
			{semPreco > 0 && (
				<div className="vg-aviso">
					{semPreco} item marcado sem preço, fora da soma.
				</div>
			)}

			<FormLink onEnviar={(d) => editar((t) => adicionarLink(t, d))} />

			{itens.length === 0 && (
				<div className="vg-vazio">
					Nenhum link salvo ainda. Cole o primeiro acima.
				</div>
			)}

			<ul className="vg-lista">
				{itens.map((item) => (
					<li key={item.linha} className="vg-produto">
						{editando === item.linha ? (
							<FormLink
								inicial={{
									titulo: item.titulo,
									url: item.url,
									preco:
										item.preco === null
											? ''
											: String(item.preco),
									frete:
										item.frete === null
											? ''
											: String(item.frete),
								}}
								onEnviar={(d) => {
									editar((t) => editarLink(t, item, d));
									setEditando(null);
								}}
								onCancelar={() => setEditando(null)}
							/>
						) : (
							<LinhaLink
								item={item}
								onMarcar={(m) =>
									editar((t) =>
										alternarLinha(t, item.linha, m),
									)
								}
								onEditar={() => setEditando(item.linha)}
								onExcluir={() =>
									editar((t) => removerMarca(t, item))
								}
							/>
						)}
					</li>
				))}
			</ul>
		</>
	);
}

interface LinhaProps {
	item: ItemLink;
	onMarcar: (marcado: boolean) => void;
	onEditar: () => void;
	onExcluir: () => void;
}

function LinhaLink({ item, onMarcar, onEditar, onExcluir }: LinhaProps) {
	const final = custoItem(item, true);
	return (
		<>
			<div className="vg-linha-marca">
				<input
					type="checkbox"
					checked={item.selecionado}
					onChange={(e) => onMarcar(e.target.checked)}
				/>
				<span className="vg-texto">
					<a
						className="vg-link-titulo"
						href={item.url}
						target="_blank"
						rel="noopener noreferrer"
						title={item.url}
					>
						{item.titulo}
					</a>
					<span className="vg-site">{dominio(item.url)}</span>
				</span>
				<button className="vg-editar" title="Editar" onClick={onEditar}>
					✎
				</button>
				<BotaoExcluir onConfirmar={onExcluir} />
			</div>
			<div
				className="vg-indicadores"
				title="Duplo clique para editar"
				onDoubleClick={onEditar}
			>
				{item.preco === null ? (
					<span>sem preço</span>
				) : (
					<>
						<span>{moeda.format(item.preco)}</span>
						{item.frete === 0 && <span>frete grátis</span>}
						{item.frete !== null && item.frete > 0 && (
							<>
								<span>+ frete {moeda.format(item.frete)}</span>
								{final !== null && (
									<span className="vg-valor-final">
										= {moeda.format(final)}
									</span>
								)}
							</>
						)}
					</>
				)}
				{item.visto && <span>{haQuanto(item.visto)}</span>}
			</div>
		</>
	);
}

interface FormLinkProps {
	inicial?: DadosLink;
	onEnviar: (dados: DadosLink) => void;
	onCancelar?: () => void;
}

function FormLink({ inicial, onEnviar, onCancelar }: FormLinkProps) {
	const [url, setUrl] = useState(inicial?.url ?? '');
	const [titulo, setTitulo] = useState(inicial?.titulo ?? '');
	const [preco, setPreco] = useState(inicial?.preco ?? '');
	const [frete, setFrete] = useState(inicial?.frete ?? '');
	const [buscando, setBuscando] = useState(false);
	const [aviso, setAviso] = useState('');
	const urlRef = useRef<HTMLInputElement>(null);
	const editando = onCancelar !== undefined;
	const valido = urlValida(url) && valorValido(preco) && valorValido(frete);

	const buscar = async () => {
		if (!urlValida(url) || buscando) return;
		setBuscando(true);
		setAviso('');
		try {
			const meta = await buscarMetadados(url.trim());
			setTitulo((t) =>
				t.trim() === '' && meta.titulo ? meta.titulo : t,
			);
			setPreco((p) =>
				p.trim() === '' && meta.preco !== null ? String(meta.preco) : p,
			);
			if (meta.titulo === null && meta.preco === null) {
				setAviso('Não achei dados nessa página. Preencha à mão.');
			}
		} catch {
			setAviso('Não consegui abrir a página. Preencha à mão.');
		} finally {
			setBuscando(false);
		}
	};

	const enviar = (e: SyntheticEvent) => {
		e.preventDefault();
		if (!valido) return;
		onEnviar({ titulo, url, preco, frete });
		if (!editando) {
			setUrl('');
			setTitulo('');
			setPreco('');
			setFrete('');
			setAviso('');
			urlRef.current?.focus();
		}
	};

	return (
		<form
			className="vg-form-link"
			onSubmit={enviar}
			onKeyDown={(e) => {
				if (e.key === 'Escape') onCancelar?.();
			}}
		>
			<div className="vg-form">
				<input
					ref={urlRef}
					className="vg-input-nome"
					autoFocus={editando}
					value={url}
					placeholder="Cole o link"
					onChange={(e) => setUrl(e.target.value)}
					onBlur={() => {
						if (!editando && titulo.trim() === '') void buscar();
					}}
				/>
				<button
					type="button"
					title="Buscar título e preço na página"
					disabled={!urlValida(url) || buscando}
					onClick={() => void buscar()}
				>
					{buscando ? '…' : '↻'}
				</button>
			</div>
			<div className="vg-form">
				<input
					className="vg-input-nome"
					value={titulo}
					placeholder="Título"
					onChange={(e) => setTitulo(e.target.value)}
				/>
				<input
					className="vg-input-preco"
					value={preco}
					placeholder="Preço"
					inputMode="decimal"
					onChange={(e) => setPreco(e.target.value)}
				/>
				<input
					className="vg-input-preco"
					value={frete}
					placeholder="Frete"
					title="Deixe vazio se não tiver frete; 0 para marcar como frete grátis"
					inputMode="decimal"
					onChange={(e) => setFrete(e.target.value)}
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
			</div>
			{aviso !== '' && <div className="vg-aviso">{aviso}</div>}
		</form>
	);
}
