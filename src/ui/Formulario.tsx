import {
	useEffect,
	useId,
	useRef,
	useState,
	type SyntheticEvent,
} from 'react';
import type { Camada, CampoDoFormulario } from '../modelos';
import type { Campos, Valores } from '../motor/frase';
import {
	chaveDoEndereco,
	criarRascunho,
	lerRascunho,
	type Rascunho,
} from '../motor/rascunho';
import { useHoje } from './useHoje';
import { useBuscaDeLink, type BuscarMetadados } from './useBuscaDeLink';

interface Props<C extends Campos> {
	camada: Camada<C>;
	/** Presente quando é edição. */
	valores?: Valores<C>;
	focar?: boolean;
	buscar: BuscarMetadados;
	/** Devolve false se não foi possível gravar; o texto digitado fica. */
	onEnviar: (valores: Valores<C>) => boolean;
	onCancelar?: () => void;
}

const MOLDE = /\{(\w+)\}/;

/** A frase com lacunas que a pessoa completa. */
export function Formulario<C extends Campos>({
	camada,
	valores,
	focar,
	buscar,
	onEnviar,
	onCancelar,
}: Props<C>) {
	const { campos } = camada.frase;
	const { molde, campos: aparencia } = camada.formulario;
	const [rascunho, setRascunho] = useState(() =>
		criarRascunho(campos, valores ?? null, camada.iniciais),
	);
	const dia = useHoje();
	const [aviso, setAviso] = useState('');
	const [invalida, setInvalida] = useState<string | null>(null);
	const formRef = useRef<HTMLFormElement>(null);
	// a busca termina depois da renderização e precisa do texto mais recente
	const rascunhoRef = useRef(rascunho);
	const montado = useRef(true);
	const enviando = useRef(false);
	const idAviso = useId();

	const trocarRascunho = (novo: Rascunho) => {
		rascunhoRef.current = novo;
		setRascunho(novo);
	};
	const {
		chave: chaveUrl,
		buscando,
		completar,
	} = useBuscaDeLink({
		campos,
		rascunho: rascunhoRef,
		mudar: trocarRascunho,
		buscar,
	});

	const mudar = (chave: string, texto: string) => {
		trocarRascunho({ ...rascunhoRef.current, [chave]: texto });
		setAviso('');
		setInvalida(null);
	};

	const focarCampo = (chave?: string) => {
		const inputs = formRef.current?.querySelectorAll<
			HTMLInputElement | HTMLSelectElement
		>('input, select') ?? [];
		const alvo = chave
			? Array.from(inputs).find((i) => i.name === chave)
			: (Array.from(inputs).find((i) => !valores && i.name === chaveUrl) ??
				Array.from(inputs).find((i) => i.type !== 'date'));
		alvo?.focus();
	};

	// só ao abrir, para não roubar o foco enquanto a pessoa digita
	useEffect(() => {
		montado.current = true;
		if (focar) focarCampo();
		return () => {
			montado.current = false;
		};
	}, []);

	const buscarDados = async () => {
		const busca = completar();
		if (!busca) return;
		const mensagem = await busca;
		// durante o envio, quem cuida da mensagem é o próprio envio
		if (montado.current && !enviando.current) setAviso(mensagem);
	};

	const gravar = () => {
		const lido = lerRascunho(campos, rascunhoRef.current, dia);
		if ('chaveInvalida' in lido) {
			const chave = lido.chaveInvalida;
			const rotulo = aparencia[chave]?.rotulo ?? 'Endereço do link';
			setInvalida(chave);
			setAviso(`Confira o campo: ${rotulo.toLowerCase()}.`);
			focarCampo(chave);
			return;
		}
		// campos que não aparecem no formulário mantêm o valor que tinham
		const juntos = { ...lido.valores };
		for (const nome of Object.keys(campos) as (keyof C & string)[]) {
			if (!(nome in aparencia) && valores) juntos[nome] = valores[nome];
		}
		const completos =
			camada.completar?.(juntos, valores ?? null, dia) ?? juntos;
		if (!onEnviar(completos) || valores) return;
		trocarRascunho(criarRascunho(campos, null, camada.iniciais));
		setAviso('');
		focarCampo();
	};

	const enviar = async () => {
		if (enviando.current) return;
		const busca = completar();
		if (busca) {
			enviando.current = true;
			const mensagem = await busca;
			enviando.current = false;
			if (!montado.current) return;
			if (mensagem) {
				// deixa a pessoa completar; o próximo envio grava direto
				setAviso(mensagem);
				return;
			}
		}
		gravar();
	};

	const entrada = (
		chave: string,
		{ rotulo, exemplo, largura }: CampoDoFormulario,
		tipo = 'text',
		teclado?: 'decimal' | 'numeric' | 'url',
	) => (
		<input
			name={chave}
			type={tipo}
			inputMode={teclado}
			className={`itan-lacuna itan-lacuna-${largura}`}
			aria-label={rotulo}
			aria-invalid={invalida === chave}
			aria-describedby={idAviso}
			placeholder={exemplo}
			value={rascunho[chave] ?? (tipo === 'date' ? dia : '')}
			onChange={(e) => {
				mudar(chave, e.target.value);
				// colar traz o endereço inteiro; digitando, espera sair do campo
				const { inputType } = e.nativeEvent as InputEvent;
				if (chave === chaveUrl && inputType === 'insertFromPaste') {
					void buscarDados();
				}
			}}
			onBlur={() => {
				if (chave === chaveUrl) void buscarDados();
			}}
		/>
	);

	const escolha = (
		chave: string,
		{ rotulo }: CampoDoFormulario,
		opcoes: readonly string[],
	) => (
		<select
			name={chave}
			className="dropdown"
			aria-label={rotulo}
			aria-invalid={invalida === chave}
			aria-describedby={idAviso}
			value={rascunho[chave] ?? ''}
			onChange={(e) => mudar(chave, e.target.value)}
		>
			{!rascunho[chave] && <option value="">escolha…</option>}
			{opcoes.map((opcao) => (
				<option key={opcao}>{opcao}</option>
			))}
		</select>
	);

	const lacuna = (nome: string) => {
		const campo = campos[nome];
		const visual = aparencia[nome];
		if (!campo || !visual) return null;
		if (campo.opcoes) return escolha(nome, visual, campo.opcoes);
		if (campo.tipo === 'data') return entrada(nome, visual, 'date');
		if (campo.tipo === 'dinheiro') {
			return entrada(nome, visual, 'text', 'decimal');
		}
		if (campo.tipo === 'inteiro') {
			return entrada(nome, visual, 'text', 'numeric');
		}
		if (campo.tipo !== 'link') return entrada(nome, visual);

		const chave = chaveDoEndereco(nome);
		return (
			<>
				{entrada(nome, visual)}
				<span>em</span>
				{entrada(
					chave,
					{
						rotulo: 'Endereço do link',
						exemplo: 'https://',
						largura: 'longa',
					},
					'text',
					'url',
				)}
			</>
		);
	};

	return (
		<form
			ref={formRef}
			className="itan-form"
			onSubmit={(e: SyntheticEvent) => {
				e.preventDefault();
				void enviar();
			}}
			onKeyDown={(e) => {
				if (e.key === 'Escape') onCancelar?.();
			}}
		>
			<div className="itan-frase-form">
				{molde.split(MOLDE).map((parte, i) =>
					i % 2 === 1 ? (
						<span key={parte} className="itan-campo">
							{lacuna(parte)}
						</span>
					) : (
						parte.trim() && <span key={`t${i}`}>{parte.trim()}</span>
					),
				)}
				<button type="submit">{valores ? 'Salvar' : 'Adicionar'}</button>
				{onCancelar && (
					<button
						type="button"
						className="itan-discreto"
						onClick={onCancelar}
					>
						Cancelar
					</button>
				)}
			</div>
			<div id={idAviso} className={`itan-aviso ${invalida ? 'is-erro' : ''}`} aria-live="polite">
				{buscando ? 'Buscando título e preço…' : aviso}
			</div>
		</form>
	);
}
