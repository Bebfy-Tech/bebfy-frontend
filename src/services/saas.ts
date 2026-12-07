import { saasClient } from './saasAuth';
import type {IdentidadeVisual} from './identidade-visual';

export type TipoPlanoSaas = 'VAREJO_BASICO' | 'VAREJO_PRO' | 'ATACADO_FULL' | 'PERSONALIZADO';
export interface PlanoEntrada { nome: string; tipo: TipoPlanoSaas; precoMensal: number; modulosPadrao?: NomeModulo[]; }

export type StatusEmpresa = 'ATIVA' | 'EM_TESTE' | 'SUSPENSA' | 'CANCELADA';
export type NomeModulo = 'CAIXA_PDV' | 'FIADOS' | 'VASILHAMES_RETORNAVEIS' | 'ENTREGAS_DELIVERY' | 'PEDIDOS_ATACADO' | 'TABELA_PRECO_VOLUME' | 'ROTAS_CAMINHOES' | 'CREDITO_B2B' | 'ESTOQUE_LOTES' | 'COMPRAS_FORNECEDORES' | 'RELATORIOS_AVANCADOS' | 'MULTI_DEPOSITOS' | 'PORTAL_B2B' | 'COMODATO_EQUIPAMENTOS' | 'VENDEDORES_EXTERNOS' | 'OPERACAO_OFFLINE';

export const MODULOS: { key: NomeModulo; nome: string; descricao: string }[] = [
  { key: 'CAIXA_PDV', nome: 'Frente de caixa e PDV', descricao: 'Vendas, recebimentos e operação de caixa' },
  { key: 'FIADOS', nome: 'Fiados', descricao: 'Controle de crédito e histórico dos clientes' },
  { key: 'VASILHAMES_RETORNAVEIS', nome: 'Vasilhames retornáveis', descricao: 'Empréstimos e devoluções de cascos' },
  { key: 'ENTREGAS_DELIVERY', nome: 'Entregas e delivery', descricao: 'Pedidos e acerto de entregadores' },
  { key: 'PEDIDOS_ATACADO', nome: 'Pedidos de atacado', descricao: 'Operações de venda por volume' },
  { key: 'TABELA_PRECO_VOLUME', nome: 'Preços por volume', descricao: 'Tabela diferenciada por quantidade' },
  { key: 'ROTAS_CAMINHOES', nome: 'Rotas e caminhões', descricao: 'Organização de rotas operacionais' },
  { key: 'CREDITO_B2B', nome: 'Crédito entre empresas', descricao: 'Controle comercial B2B' },
  { key: 'ESTOQUE_LOTES', nome: 'Estoque e lotes', descricao: 'Rastreabilidade e validade de estoque' },
  { key: 'COMPRAS_FORNECEDORES', nome: 'Compras e fornecedores', descricao: 'Gestão de abastecimento e compras' },
  { key: 'RELATORIOS_AVANCADOS', nome: 'Relatórios avançados', descricao: 'Análises e acompanhamento do negócio' },
  { key: 'MULTI_DEPOSITOS', nome: 'Multi-depósitos', descricao: 'Estoque e transferências entre depósitos' },
  { key: 'PORTAL_B2B', nome: 'Portal de pedidos B2B', descricao: 'Catálogo e pedidos empresariais' },
  { key: 'COMODATO_EQUIPAMENTOS', nome: 'Comodato de equipamentos', descricao: 'Controle de equipamentos cedidos a clientes' },
  { key: 'VENDEDORES_EXTERNOS', nome: 'Vendedores externos', descricao: 'Carteiras e pedidos comerciais em campo' },
  { key: 'OPERACAO_OFFLINE', nome: 'Operação offline', descricao: 'Vendas e sincronização com conexão intermitente' },
];

export interface SaasModuloEmpresaVisao {id:number;nomeFantasia:string;slug:string;status:StatusEmpresa;planoId:number|null;plano:{id:number;nome:string;modulosPadrao:NomeModulo[]}|null;modulosAtivos:{modulo:NomeModulo;ativo:boolean}[];efetivos:Record<NomeModulo,boolean>}
export interface PlanoSaas {
  id: number;
  nome: string;
  tipo: TipoPlanoSaas;
  precoMensal: string | number;
  criadoEm: string;
  modulosPadrao?: NomeModulo[];
  resumo?: {total:number;ativas:number;emTeste:number;suspensas:number;canceladas:number};
}
export interface ModuloEmpresa {
  id: number;
  empresaId: number;
  modulo: NomeModulo;
  ativo: boolean;
}
export interface EmpresaSaas {
  id: number;
  nomeFantasia: string;
  razaoSocial: string | null;
  cnpj: string | null;
  slug: string;
  subdominio: string | null;
  status: StatusEmpresa;
  testeAte?: string | null;
  inadimplente: boolean;
  liberacaoFinanceiraAte: string | null;
  historicoLiberacoes?: Array<{ id: string; operadorId: string; dias: number; motivo: string; liberadoAte: string; criadoEm: string }>;
  planoId: number | null;
  plano: PlanoSaas | null;
  modulosAtivos: ModuloEmpresa[];
  criadoEm: string;
  _count: {
    funcionarios: number;
    produtos: number;
    vendas: number;
    clientes?: number;
  };
  funcionarios?: Array<{
    id: string; codigo: number | null; nome: string; cpf: string; telefone: string | null;
    usuario?: { email: string; ativo: boolean } | null;
  }>;
  config?: {
    nomeEmpresa: string;
    telefone: string | null;
    endereco: string | null;
  } | null;
}
export type SaasEmpresaLista=Omit<EmpresaSaas,'funcionarios'>&{funcionarios?:Array<{id:string;nome:string;usuario?:{email:string;ativo:boolean}|null}>};
export interface SaasEmpresasPagina {itens:SaasEmpresaLista[];total:number;pagina:number;limite:number;}
export interface CriarEmpresaSaas {
  nome: string;
  documento: string;
  subdominio: string;
  email: string;
  telefone: string;
  planoId: number;
  nomeResponsavel: string;
  cpfResponsavel: string;
  senhaInicial: string;
  identidadeVisual?:IdentidadeVisual;
}

export interface SaasCobranca {
  id:string;empresaId:number;referencia:string;valor:number|string;vencimento:string;
  pagoEm:string|null;linhaDigitavel:string|null;observacao:string|null;criadoEm:string;
}
export interface CriarSaasCobranca {referencia:string;valor:number;vencimento:string;linhaDigitavel?:string;observacao?:string;}
export interface SaasModuloDescricao { modulo: NomeModulo; nome: string; descricao: string; atualizadoEm: string }
export interface AtualizarEmpresaSaas {
  nomeFantasia?: string; razaoSocial?: string; documento?: string; telefone?: string;
  nomeResponsavel?: string; cpfResponsavel?: string; emailResponsavel?: string; senhaTemporaria?: string;
}


export interface SaasPagamento {
  id: string; cobrancaId: string; valor: number; pagoEm: string;
  forma: string; observacao: string | null; operadorId: string; criadoEm: string;
}
export interface SaasCobrancaFinanceiro extends SaasCobranca {
  recebido: number; saldo: number;
  status: 'PAGO' | 'VENCIDO' | 'PENDENTE' | 'PARCIAL';
  pagamentos: SaasPagamento[];
}
export interface SaasFinanceiroEmpresa {
  id: number; nomeFantasia: string; slug: string; status: StatusEmpresa;
  inadimplente: boolean; liberacaoFinanceiraAte: string | null;
  plano: {nome: string; precoMensal: number|string} | null;
  configuracaoCobrancaSaas?: {recorrente:boolean;diaVencimento:number}|null;
}
export interface SaasFinanceiroResumo {
  empresas: SaasFinanceiroEmpresa[];
  cobrancas: SaasCobrancaFinanceiro[];
}
export interface SaasAnexoFinanceiro {
  id:string; empresaId:number; cobrancaId:string|null; tipo:'BOLETO'|'COMPROVANTE';
  nome:string; mime:string; tamanho:number; operadorId:string; criadoEm:string;
}
export interface SaasFinanceiroEvento {
  id: string; empresaId: number; operadorId: string;
  acao: string; descricao: string; criadoEm: string;
}
export interface RegistrarPagamentoSaas {
  valor: number; pagoEm: string; forma: string; observacao?: string;
}

export type ChamadoStatus = 'PENDENTE'|'EM_ATENDIMENTO'|'AGUARDANDO_CLIENTE'|'COM_DEV'|'RESOLVIDO'|'CANCELADO';
export type ChamadoPrioridade = 'BAIXA'|'NORMAL'|'ALTA'|'URGENTE';
export type ChamadoCategoria = 'DUVIDA'|'ERRO'|'CONFIGURACAO'|'FINANCEIRO'|'SOLICITACAO'|'OUTRO';
export interface SaasChamadoAnexo {
  id:string;chamadoId:string;nome:string;mime:string;tamanho:number;operadorId:string;criadoEm:string;
}
export interface SaasChamadoEvento {
  id: string; chamadoId: string; operadorId: string; acao: string; mensagem: string; criadoEm: string;
}
export interface SaasChamado {
  id:string;numero:number;empresaId:number;titulo:string;descricao:string;
  contatoNome:string|null; contatoTelefone:string|null;
  categoria:ChamadoCategoria;prioridade:ChamadoPrioridade;status:ChamadoStatus;
  comDev:boolean;responsavelId:string|null;devResponsavel:string|null;
  solucao:string|null;abertoPorId:string;resolvidoEm:string|null;criadoEm:string;atualizadoEm:string;
  empresa:{id:number;nomeFantasia:string;slug:string};
  eventos?:SaasChamadoEvento[];
  _count?:{eventos:number};
}
export interface CriarSaasChamado {
  empresaId:number;titulo:string;descricao:string;contatoNome?:string;contatoTelefone?:string;
  categoria?:ChamadoCategoria;prioridade?:ChamadoPrioridade;responsavelId?:string;
}
export interface AtualizarSaasChamado {
  titulo?:string;descricao?:string;contatoNome?:string;contatoTelefone?:string;
  categoria?:ChamadoCategoria;prioridade?:ChamadoPrioridade;status?:ChamadoStatus;
  comDev?:boolean;responsavelId?:string;devResponsavel?:string;solucao?:string;
}
export interface SaasAuditEvent {
  id:string;operadorId:string;metodo:string;rota:string;campos:string[];recursoId:string|null;criadoEm:string;
}
export interface SaasTenantMonitor {
  id:number;nomeFantasia:string;slug:string;status:StatusEmpresa;
  inadimplente:boolean;criadoEm:string;
  liberacaoFinanceiraAte?:string|null;plano?:{nome:string}|null;
  _count:{funcionarios:number;produtos:number;vendas:number;clientes?:number};
  usuariosAtivos:number;usuariosRecentes:number;ultimoAcesso:string|null;
  vendasConcluidas7d?:number;consultadoEm?:string;
}
export interface EnderecoDisponivel { subdominio:string; disponivel:boolean; sugestoes:string[]; }
export interface SaasAuditPage {
 itens:Array<SaasAuditEvent & {operador:{id:string;nome:string;codigo:number}|null}>;
 total:number;pagina:number;limite:number;resumo:{operadores:number;porMetodo:Record<string,number>};
}
export interface SaasAuditQuery {busca?:string;operador?:string;metodo?:string;inicio?:string;fim?:string;pagina:number;limite:number;ordem:string}
export interface SaasAssinaturaPagina {
 empresa:{id:number;status:StatusEmpresa;testeAte:string|null;plano:{id:number;nome:string;precoMensal:string|number}|null};
 total:number;pagina:number;limite:number;
 itens:Array<SaasFinanceiroEvento & {operadorNome:string|null}>;
}
export const saasApi = {
  historicoAssinatura: (id:number,pagina:number) => saasClient.get<SaasAssinaturaPagina>(`/saas/admin/empresas/${id}/assinatura/historico`,{params:{pagina}}).then(r=>r.data),
  auditoriaPaginada: (params:SaasAuditQuery)=>saasClient.get<SaasAuditPage>('/saas/admin/auditoria/paginada',{params}).then(r=>r.data),
  verificarEndereco: (subdominio:string) => saasClient.get<EnderecoDisponivel>('/saas/admin/empresas/verificar-endereco',{params:{subdominio}}).then(r=>r.data),
  auditoria: () => saasClient.get<SaasAuditEvent[]>('/saas/admin/auditoria').then(r=>r.data),
  monitoramento: () => saasClient.get<SaasTenantMonitor[]>('/saas/admin/monitoramento').then(r=>r.data),
  empresasSuporte: () => saasClient.get<Array<{id:number;nomeFantasia:string;slug:string;status:StatusEmpresa}>>('/saas/admin/suporte/empresas').then(r=>r.data),
  operadoresSuporte: () => saasClient.get<Array<{id:string;nome:string;codigo:number}>>('/saas/admin/suporte/operadores').then(r=>r.data),
  anexosChamado: (id:string) => saasClient.get<SaasChamadoAnexo[]>('/saas/admin/suporte/chamados/'+id+'/anexos').then(r=>r.data),
  anexarChamado: (id:string,file:File) => {
    const form=new FormData();form.append('arquivo',file);
    return saasClient.post<SaasChamadoAnexo>('/saas/admin/suporte/chamados/'+id+'/anexos',form,{headers:{'Content-Type':undefined}}).then(r=>r.data);
  },
  baixarAnexoChamado: (id:string,anexoId:string) => saasClient.get<Blob>('/saas/admin/suporte/chamados/'+id+'/anexos/'+anexoId,{responseType:'blob'}).then(r=>r.data),
  chamadosSuporte: () => saasClient.get<SaasChamado[]>('/saas/admin/suporte/chamados').then(r=>r.data),
  chamadoSuporte: (id:string) => saasClient.get<SaasChamado>('/saas/admin/suporte/chamados/'+id).then(r=>r.data),
  criarChamadoSuporte: (data:CriarSaasChamado) => saasClient.post<SaasChamado>('/saas/admin/suporte/chamados',data).then(r=>r.data),
  atualizarChamadoSuporte: (id:string,data:AtualizarSaasChamado) => saasClient.patch<SaasChamado>('/saas/admin/suporte/chamados/'+id,data).then(r=>r.data),
  registrarInteracaoSuporte: (id:string,mensagem:string) => saasClient.post<SaasChamadoEvento>('/saas/admin/suporte/chamados/'+id+'/interacoes',{mensagem}).then(r=>r.data),

  anexosFinanceiros: (id:number) => saasClient.get<SaasAnexoFinanceiro[]>(`/saas/admin/financeiro/empresas/${id}/anexos`).then(r=>r.data),
  anexarFinanceiro: (id:number,arquivo:File,tipo:'BOLETO'|'COMPROVANTE',cobrancaId?:string) => {
    const form=new FormData();form.append('arquivo',arquivo);form.append('tipo',tipo);
    if(cobrancaId)form.append('cobrancaId',cobrancaId);
    return saasClient.post<SaasAnexoFinanceiro>(`/saas/admin/financeiro/empresas/${id}/anexos`,form,{headers:{'Content-Type':undefined}}).then(r=>r.data);
  },
  baixarAnexoFinanceiro: (id:number,anexoId:string) => saasClient.get<Blob>(`/saas/admin/financeiro/empresas/${id}/anexos/${anexoId}`,{responseType:'blob'}).then(r=>r.data),
  configurarRecorrencia: (id:number,dados:{recorrente:boolean;diaVencimento:number}) => saasClient.patch('/saas/admin/financeiro/empresas/'+id+'/recorrencia',dados).then(r=>r.data),
  gerarMensalidades: (competencia:string) => saasClient.post<{competencia:string;geradas:number;ignoradas:number;elegiveis:number}>('/saas/admin/financeiro/gerar-mensalidades',{competencia}).then(r=>r.data),
  financeiro: () => saasClient.get<SaasFinanceiroResumo>('/saas/admin/financeiro').then(r=>r.data),
  historicoFinanceiro: (id:number) => saasClient.get<SaasFinanceiroEvento[]>(`/saas/admin/financeiro/empresas/${id}/historico`).then(r=>r.data),
  registrarPagamento: (id:number,cobrancaId:string,dados:RegistrarPagamentoSaas) => saasClient.post<SaasPagamento>(`/saas/admin/financeiro/empresas/${id}/cobrancas/${cobrancaId}/pagamentos`,dados).then(r=>r.data),
  cobrancas: (id:number) => saasClient.get<SaasCobranca[]>('/saas/admin/empresas/'+id+'/cobrancas').then(r=>r.data),
  criarCobranca: (id:number,dados:CriarSaasCobranca) => saasClient.post<SaasCobranca>('/saas/admin/empresas/'+id+'/cobrancas',dados).then(r=>r.data),
  marcarPagamento: (id:number,cobrancaId:string,pago:boolean) => saasClient.patch<SaasCobranca>('/saas/admin/empresas/'+id+'/cobrancas/'+cobrancaId+'/pagamento',{pago}).then(r=>r.data),
  catalogoModulos: () => saasClient.get<CatalogoModulos>('/saas/admin/modulos/catalogo').then(r=>r.data),
  visaoModulos: () => saasClient.get<SaasModuloEmpresaVisao[]>('/saas/admin/modulos/visao').then(r=>r.data),
  restaurarModulo: (id:number,modulo:NomeModulo) => saasClient.delete<{modulo:NomeModulo;ativo:boolean}>(`/saas/admin/empresas/${id}/modulos/${modulo}`).then(r=>r.data),
  descricoesModulos: () => saasClient.get<SaasModuloDescricao[]>('/saas/admin/modulos').then(r=>r.data),
  personalizarModulo: (modulo: NomeModulo, dados: {nome:string;descricao:string}) => saasClient.patch<SaasModuloDescricao>('/saas/admin/modulos/'+modulo,dados).then(r=>r.data),
  empresasPaginadas: (params:{busca:string;status:string;plano:string;financeiro:string;pagina:string;limite:string;ordem:string}) => saasClient.get<SaasEmpresasPagina>('/saas/admin/empresas/paginadas',{params}).then(r=>r.data),
  empresas: () => saasClient.get<EmpresaSaas[]>('/saas/admin/empresas').then(r => r.data),
  empresa: (id: number) => saasClient.get<EmpresaSaas>(`/saas/admin/empresas/${id}`).then(r => r.data),
  planos: () => saasClient.get<PlanoSaas[]>('/saas/admin/planos').then(r => r.data),
  criarPlano: (dados: PlanoEntrada) => saasClient.post<PlanoSaas>('/saas/admin/planos', dados).then(r => r.data),
  editarPlano: (id: number, dados: PlanoEntrada) => saasClient.patch<PlanoSaas>(`/saas/admin/planos/${id}`, dados).then(r => r.data),
  editarEmpresa: (id: number, dados: AtualizarEmpresaSaas) =>
    saasClient.patch<EmpresaSaas>(`/saas/admin/empresas/${id}`, dados).then(r => r.data),
  criarEmpresa: (dados: CriarEmpresaSaas) => saasClient.post('/saas/admin/empresas', dados).then(r => r.data),
  definirInadimplencia: (id: number, inadimplente: boolean) =>
    saasClient.patch<EmpresaSaas>(`/saas/admin/empresas/${id}/inadimplencia`, { inadimplente }).then(r => r.data),
  liberarTemporariamente: (id: number, dias: number, motivo: string) =>
    saasClient.post<EmpresaSaas>(`/saas/admin/empresas/${id}/liberar-acesso`, { dias, motivo }).then(r => r.data),
  prorrogarTeste: (id:number,dias:number,motivo:string) => saasClient.post<EmpresaSaas>(`/saas/admin/empresas/${id}/teste`,{dias,motivo}).then(r=>r.data),
  alterarStatus: (id: number, status: StatusEmpresa, motivo?:string) =>
    saasClient.patch<EmpresaSaas>(`/saas/admin/empresas/${id}/status`, { status, ...(motivo?{motivo}:{}) }).then(r => r.data),
  alterarPlano: (id: number, planoId: number) =>
    saasClient.patch<EmpresaSaas>(`/saas/admin/empresas/${id}/plano`, { planoId }).then(r => r.data),
  alternarModulo: (id: number, modulo: NomeModulo, ativo: boolean) =>
    saasClient.patch<ModuloEmpresa>(`/saas/admin/empresas/${id}/modulos`, { modulo, ativo }).then(r => r.data),
};

/** Commercial presets mirror the backend; unfinished modules cannot be sold. */
export type CatalogoModulos = {disponiveis:NomeModulo[];pendentes:NomeModulo[];planosPadrao:Record<TipoPlanoSaas,NomeModulo[]>};
export const PENDENTES: NomeModulo[] = ['PEDIDOS_ATACADO',...(import.meta.env.VITE_COMERCIAL_ATACADO_ENABLED==='true'?[]:['TABELA_PRECO_VOLUME' as NomeModulo]),'ROTAS_CAMINHOES','CREDITO_B2B',...(import.meta.env.VITE_MULTI_DEPOSITOS_ENABLED==='true'?[]:['MULTI_DEPOSITOS' as NomeModulo]),'PORTAL_B2B','COMODATO_EQUIPAMENTOS','VENDEDORES_EXTERNOS','OPERACAO_OFFLINE'];
export const DISPONIVEIS = MODULOS.filter(m=>!PENDENTES.includes(m.key));
export const MODULOS_LEGADOS: NomeModulo[] = ['CAIXA_PDV','FIADOS','VASILHAMES_RETORNAVEIS','ENTREGAS_DELIVERY','ESTOQUE_LOTES','COMPRAS_FORNECEDORES','RELATORIOS_AVANCADOS'];
export const MODULOS_ADICIONAIS: NomeModulo[] = ['MULTI_DEPOSITOS','PORTAL_B2B','COMODATO_EQUIPAMENTOS','VENDEDORES_EXTERNOS','OPERACAO_OFFLINE'];
export const MODULOS_PREVISTOS_POR_PLANO: Record<TipoPlanoSaas,NomeModulo[]> = {
 VAREJO_BASICO:['CAIXA_PDV','FIADOS'],
 VAREJO_PRO:[...MODULOS_LEGADOS],
 ATACADO_FULL:[...MODULOS_LEGADOS,'PEDIDOS_ATACADO','TABELA_PRECO_VOLUME','ROTAS_CAMINHOES','CREDITO_B2B'],
 PERSONALIZADO:[],
};
export const PLANOS_PADRAO = Object.fromEntries(Object.entries(MODULOS_PREVISTOS_POR_PLANO).map(([tipo,modulos])=>[tipo,modulos.filter(m=>DISPONIVEIS.some(d=>d.key===m))])) as Record<TipoPlanoSaas,NomeModulo[]>;
export const DEPENDENCIAS_MODULOS: Partial<Record<NomeModulo,readonly NomeModulo[]>> = {
 PEDIDOS_ATACADO:['ESTOQUE_LOTES','TABELA_PRECO_VOLUME'],
 ROTAS_CAMINHOES:['PEDIDOS_ATACADO','MULTI_DEPOSITOS'],
 MULTI_DEPOSITOS:['ESTOQUE_LOTES'],
 PORTAL_B2B:['PEDIDOS_ATACADO'],
 VENDEDORES_EXTERNOS:['PEDIDOS_ATACADO'],
 OPERACAO_OFFLINE:['CAIXA_PDV'],
};
export function moduloLiberado(empresa:EmpresaSaas,modulo:NomeModulo,disponiveis:readonly NomeModulo[]=DISPONIVEIS.map(d=>d.key)):boolean {
 const contratados=empresa.planoId==null?MODULOS_LEGADOS:empresa.plano?.modulosPadrao??[];
 const permitido=(key:NomeModulo,caminho:ReadonlySet<NomeModulo>):boolean=>{
  if(caminho.has(key)||!disponiveis.includes(key))return false;
  const ativo=empresa.modulosAtivos.find(m=>m.modulo===key)?.ativo??contratados.includes(key);
  return ativo&&(DEPENDENCIAS_MODULOS[key]??[]).every(dep=>permitido(dep,new Set([...caminho,key])));
 };
 return permitido(modulo,new Set());
}
