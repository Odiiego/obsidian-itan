import { useEffect, useState } from 'react';
import { hoje } from '../core/datas';

/** O dia de hoje, que acompanha a virada mesmo com a nota aberta. */
export function useHoje(): string {
	const [dia, setDia] = useState(() => hoje());
	useEffect(() => {
		const relogio = window.setInterval(() => setDia(hoje()), 30_000);
		return () => window.clearInterval(relogio);
	}, []);
	return dia;
}
