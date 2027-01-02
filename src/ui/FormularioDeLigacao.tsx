import { useEffect, useState, type SyntheticEvent } from 'react';
import type { Referencia } from '../motor/campos';
import { listarAlvos, type Alvo } from '../motor/ligacao';
import type { OutrasListas } from './outrasListas';

interface Props {
	/** Nome do item de origem, sugerido como produto. */
	nome: string;
	/** Tipo das listas que podem ser escolhidas. */
	modelo: string;
	outras: OutrasListas;
	/** Devolve false se a ligação não pôde ser gravada. */
	onLigar: (alvo: Referencia) => boolean;
	onCancelar: () => void;
}

const NOVA = '';
const NOVO = 'novo';

/** Escolhe a lista e, dentro dela, o item para onde apontar. */
export function FormularioDeLigacao({
	nome,
	modelo,
	outras,
	onLigar,
	onCancelar,
}: Props) {
	const [listas] = useState(() => outras.listar(modelo));
	const [caminho, setCaminho] = useState(listas[0]?.caminho ?? NOVA);
	const [nomeDaNova, setNomeDaNova] = useState('');
	const [alvos, setAlvos] = useState<Alvo[]>([]);
	// null cria um item novo
	const [alvo, setAlvo] = useState<Alvo | null>(null);
	const [aviso, setAviso] = useState('');
	const [enviando, setEnviando] = useState(false);

	useEffect(() => {
		let atual = true;
		setAlvos([]);
		setAlvo(null);
		if (caminho === NOVA) return;
		outras.lerItens(caminho).then(
			(itens) => {
				if (!atual) return;
				const lidos = listarAlvos(itens, nome);
				setAlvos(lidos.alvos);
				setAlvo(lidos.sugerido);
			},
			() => atual && setAviso('Não foi possível ler essa lista.'),
		);
		return () => {
			atual = false;
		};
	}, [outras, caminho, nome]);

	const existe = alvos.some(
		(a) => a.rotulo.toLowerCase() === nome.toLowerCase(),
	);

	const enviar = async () => {
		if (enviando) return;
		if (caminho === NOVA && nomeDaNova.trim() === '') {
			setAviso('Dê um nome para a nova lista.');
			return;
		}
		setEnviando(true);
		try {
			const referencia = await outras.apontarProduto(
				caminho === NOVA ? { nomeDaNova } : { caminho },
				nome,
				alvo?.linha,
			);
			if (onLigar(referencia)) return;
			setAviso('');
		} catch (erro) {
			setAviso(
				erro instanceof Error
					? erro.message
					: 'Não foi possível ligar as listas.',
			);
		}
		setEnviando(false);
	};

	return (
		<form
			className="itan-form"
			onSubmit={(e: SyntheticEvent) => {
				e.preventDefault();
				void enviar();
			}}
			onKeyDown={(e) => {
				if (e.key === 'Escape') onCancelar();
			}}
		>
			<div className="itan-frase-form">
				<span>Comprar em</span>
				<select
					autoFocus
					className="dropdown"
					aria-label="Lista de links"
					value={caminho}
					onChange={(e) => {
						setCaminho(e.target.value);
						setAviso('');
					}}
				>
					{listas.map((l) => (
						<option key={l.caminho} value={l.caminho}>
							{l.nome}
						</option>
					))}
					<option value={NOVA}>nova lista…</option>
				</select>
				{caminho === NOVA ? (
					<input
						type="text"
						className="itan-lacuna itan-lacuna-longa"
						aria-label="Nome da nova lista"
						placeholder="Livros para comprar"
						value={nomeDaNova}
						onChange={(e) => {
							setNomeDaNova(e.target.value);
							setAviso('');
						}}
					/>
				) : (
					<label className="itan-campo">
						no item
						<select
							className="dropdown"
							value={alvo?.linha.linha ?? NOVO}
							onChange={(e) =>
								setAlvo(
									alvos.find(
										(a) =>
											String(a.linha.linha) ===
											e.target.value,
									) ?? null,
								)
							}
						>
							{!existe && (
								<option value={NOVO}>{nome} (novo)</option>
							)}
							{alvos.map(({ linha: { linha }, rotulo }) => (
								<option key={linha} value={linha}>
									{rotulo}
								</option>
							))}
						</select>
					</label>
				)}
				<button type="submit" disabled={enviando}>
					Ligar
				</button>
				<button
					type="button"
					className="itan-discreto"
					onClick={onCancelar}
				>
					Cancelar
				</button>
			</div>
			<div className="itan-aviso" aria-live="polite">
				{aviso}
			</div>
		</form>
	);
}
