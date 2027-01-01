import { useState, type SyntheticEvent } from 'react';
import { dataLegivel } from '../core/datas';
import type { Modelo } from '../modelos';
import type { DadosDaNota, PropriedadeEditavel } from '../motor/propriedades';

const ROTULOS: Record<PropriedadeEditavel, string> = {
	assunto: 'Assunto',
	local: 'Local',
	data: 'Data',
};

interface Props {
	modelo: Modelo;
	dados: DadosDaNota;
	onSalvar: (dados: DadosDaNota) => boolean;
}

/** "mercado · Mercado X · 31/12/2026", editável com um clique. */
export function Propriedades({ modelo, dados, onSalvar }: Props) {
	const [rascunho, setRascunho] = useState<DadosDaNota | null>(null);
	const chaves = modelo.propriedades;
	if (chaves.length === 0) return null;

	if (rascunho === null) {
		const resumo = chaves
			.map((c) => dados[c])
			.filter((v) => v !== undefined)
			.map(dataLegivel)
			.join(' · ');
		const faltando = `Definir ${chaves.map((c) => ROTULOS[c].toLowerCase()).join(', ')}`;
		return (
			<button
				type="button"
				className="itan-discreto itan-propriedades"
				aria-label={resumo ? `Editar: ${resumo}` : faltando}
				onClick={() =>
					setRascunho(
						Object.fromEntries(
							chaves.map((c) => [c, dados[c] ?? '']),
						),
					)
				}
			>
				{resumo || faltando}
			</button>
		);
	}

	const enviar = (e: SyntheticEvent) => {
		e.preventDefault();
		if (onSalvar(rascunho)) setRascunho(null);
	};

	return (
		<form
			className="itan-frase-form"
			onSubmit={enviar}
			onKeyDown={(e) => {
				if (e.key === 'Escape') setRascunho(null);
			}}
		>
			{chaves.map((chave) => (
				<label key={chave} className="itan-campo">
					{ROTULOS[chave]}
					<input
						type={chave === 'data' ? 'date' : 'text'}
						className="itan-lacuna itan-lacuna-media"
						value={rascunho[chave] ?? ''}
						onChange={(e) =>
							setRascunho({ ...rascunho, [chave]: e.target.value })
						}
					/>
				</label>
			))}
			<button type="submit">Salvar</button>
			<button
				type="button"
				className="itan-discreto"
				onClick={() => setRascunho(null)}
			>
				Cancelar
			</button>
		</form>
	);
}
