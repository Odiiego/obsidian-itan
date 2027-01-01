/** Data local em ISO, "2026-12-31". */
export function hoje(agora = new Date()): string {
	const dois = (n: number) => String(n).padStart(2, '0');
	return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
}

/** "2026-12-31" vira "31/12/2026"; qualquer outro texto volta como veio. */
export function dataLegivel(iso: string): string {
	return iso.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');
}
