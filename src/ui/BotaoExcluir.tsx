import { useState } from 'react';

interface Props {
	nome: string;
	onConfirmar: () => void;
}

/** O primeiro clique pede confirmação; sair do botão cancela. */
export function BotaoExcluir({ nome, onConfirmar }: Props) {
	const [armado, setArmado] = useState(false);
	return (
		<button
			type="button"
			className={`itan-discreto ${armado ? 'itan-excluir-armado' : ''}`}
			aria-label={`${armado ? 'Confirmar exclusão' : 'Excluir'}: ${nome}`}
			onClick={() => {
				setArmado(!armado);
				if (armado) onConfirmar();
			}}
			onBlur={() => setArmado(false)}
			onMouseLeave={() => setArmado(false)}
		>
			{armado ? 'excluir mesmo?' : 'excluir'}
		</button>
	);
}
