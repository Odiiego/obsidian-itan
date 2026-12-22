export type Layout = 'compras' | 'links';

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;

export function lerLayout(conteudo: string): Layout {
	const frontmatter = FRONTMATTER.exec(conteudo)?.[1];
	if (!frontmatter) return 'compras';
	const m = /^layout:\s*(\S+)\s*$/m.exec(frontmatter);
	return m?.[1] === 'links' ? 'links' : 'compras';
}

export function conteudoInicial(layout: Layout): string {
	return layout === 'links' ? '---\nlayout: links\n---\n' : '';
}
