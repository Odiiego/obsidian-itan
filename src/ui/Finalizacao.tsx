import { useState, type SyntheticEvent } from 'react';
import { dataLegivel } from '../core/datas';
import type { Finalizacao as Textos } from '../modelos';
import { useHoje } from './useHoje';

interface Props {
	textos: Textos;
	finalizada?: string;
	resumo: string;
	/** Data em ISO, ou texto vazio para reabrir a lista. */
	onMudar: (data: string) => boolean;
}

/** Fecha a lista com o dia em que ela aconteceu, e não o dia em que nasceu. */
export function Finalizacao({ textos, finalizada, resumo, onMudar }: Props) {
	const dia = useHoje();
	const [aberta, setAberta] = useState(false);
	// null enquanto a pessoa não escolhe outra data
	const [escolhida, setEscolhida] = useState<string | null>(null);
	const data = escolhida ?? dia;

	const fechar = () => {
		setAberta(false);
		setEscolhida(null);
	};

	if (finalizada) {
		return (
			<div className="itan-finalizacao">
				<strong>
					{textos.feita} {dataLegivel(finalizada)} · {resumo}
				</strong>
				<button
					type="button"
					className="itan-discreto"
					onClick={() => onMudar('')}
				>
					reabrir
				</button>
			</div>
		);
	}

	if (!aberta) {
		return (
			<div className="itan-finalizacao">
				<button type="button" onClick={() => setAberta(true)}>
					{textos.acao}
				</button>
			</div>
		);
	}

	return (
		<form
			className="itan-finalizacao"
			onSubmit={(e: SyntheticEvent) => {
				e.preventDefault();
				if (onMudar(data)) fechar();
			}}
			onKeyDown={(e) => {
				if (e.key === 'Escape') fechar();
			}}
		>
			<label className="itan-campo">
				{textos.pergunta}
				<input
					type="date"
					required
					className="itan-lacuna itan-lacuna-media"
					value={data}
					onChange={(e) => setEscolhida(e.target.value)}
				/>
			</label>
			<span>· {resumo}</span>
			<button type="submit">{textos.acao}</button>
			<button type="button" className="itan-discreto" onClick={fechar}>
				Cancelar
			</button>
		</form>
	);
}
