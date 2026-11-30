import { api } from './api';

export type FormaPagamento = 'DINHEIRO' | 'PIX' | 'CARTAO_DEBITO' | 'CARTAO_CREDITO' | 'FIADO';
export type StatusVenda = 'CONCLUIDA' | 'ORCAMENTO' | 'CANCELADA';
export type StatusCaixa = 'ABERTO' | 'FECHADO';
export type TipoEntrega = 'RETIRADA_BALCAO' | 'DELIVERY';

export interface EmbalagemVenda { id:string; nome:string; codigoBarras:string|null; fatorConversao:number; precoVenda:string|number; ativo:boolean }

export interface Produto {
  embalagens?:EmbalagemVenda[];
  embalagemEncontrada?:EmbalagemVenda;
  retornavel?: boolean;
  tipoVasilhameId?: number | null;
  id: number;
  nome: string;
  codigoBarras: string | null;
  categoria?: { id: string; nome: string } | null;
  marca?: string | null;
  estoqueAtual: number;
  estoqueMinimo?: number;
  unidadeMedida: string;
  unidadeMedidaId?:string|null;
  unidadeEmbalagemId?:string|null;
  unidadeEmbalagemSigla?:string|null;
  precoCusto?: string | number | null;
  precoVendaVarejo: string | number;
  precoVendaAtacado: string | number | null;
  fardoQuantidade: number | null;
  ativo: boolean;
  lotes?: Array<{ id: number; numeroLote?: string | null; quantidade: number; dataVencimento?: string | null }>;
}

export type ModalidadeCredito = 'BLOQUEADO' | 'LIMITADO' | 'ILIMITADO';
export interface Cliente {
  cpfCnpj?: string | null;
  codigoCliente?: number;
  telefone?: string | null;
  modalidadeCredito?: ModalidadeCredito;
  criadoEm?:string;
  id: string;
  nome: string;
  saldoDevedor: string | number;
  limiteCredito: string | number;
  cascosEmPosse: number;
  ativo: boolean;
}

export interface Caixa {
  operador?:{id:string;nome:string};
  totalVendas?:number;
  quantidadeVendas?:number;
  id: string;
  operadorId: string;
  depositoId?:string|null;
  status: StatusCaixa;
  saldoInicial: string | number;
  saldoFinalSistema?: string | number | null;
  abertoEm: string;
  fechadoEm?: string | null;
}

export interface ItemVendaEntrada {
  produtoId: number;
  quantidade: number;
  precoUnitario: number;
  isFardo?: boolean;
  embalagemId?:string;
  fatorConversaoEsperado?:number;
}

export interface PagamentoVendaEntrada {
  formaPagamento: FormaPagamento;
  formaCadastroId?:string;
  parcelas?:number;
  valor: number;
  troco?: number;
}

export interface NovaVenda {
  chaveOperacao?:string;
  caixaId: string;
  funcionarioId: string;
  clienteId?: string;
  desconto?: number;
  taxaEntrega?: number;
  tipoEntrega?: TipoEntrega;
  enderecoEntrega?: string;
  cascosDevolvidos?: number;
  devolucoesCascos?: {tipoVasilhameId:number|null;quantidade:number}[];
  itens: ItemVendaEntrada[];
  pagamentos: PagamentoVendaEntrada[];
}

export interface Venda {
  tipoEntrega?:TipoEntrega;
  funcionarioId?:string;
  funcionario?:{id:string;nome:string}|null;
  cliente?:{id:string;nome:string}|null;
  caixa?:{id:string;status:StatusCaixa}|null;
  subtotal?:string|number;
  desconto?:string|number;
  taxaEntrega?:string|number;
  enderecoEntrega?:string|null;
  id: string;
  codigoVenda: number;
  valorTotal: string | number;
  status: StatusVenda;
  criadoEm: string;
  caixaId: string;
  clienteId: string | null;
  itens: Array<{
    id: string;
    produtoId: number;
    produto?:Produto|null;
    unidadesEstoque?:number|null;
    embalagemIdSnapshot?:string|null;
    embalagemNomeSnapshot?:string|null;
    fatorConversaoSnapshot?:number|null;
    produtoNomeSnapshot?:string|null;
    lotesBaixados?:Array<{id:string;loteId:number;numeroLote:string|null;dataVencimento:string|null;quantidade:number}>;
    quantidade: number;
    precoUnitario: string | number;
    precoTotal: string | number;
  }>;
  pagamentos: Array<{
    formaPagamento: FormaPagamento;
    formaNome?:string|null;
    parcelasPagamento?:number;
    valor: string | number;
    troco: string | number;
  }>;
}

export interface ComprovanteNaoFiscal {
  tipo: 'COMPROVANTE_NAO_FISCAL';
  titulo: 'COMPROVANTE NÃO FISCAL';
  aviso: string;
  loja: { nome: string; telefone: string | null; endereco: string | null; mensagem?: string | null; logoBase64?: string | null };
  venda: {
    id: string; numero: number; realizadaEm: string; status: StatusVenda;
    operador: string; cliente: string | null;
  };
  itens: Array<{
    descricao: string; unidade: string; quantidade: number; fatorConversao?:number|null;
    precoUnitario: number; total: number;
  }>;
  valores: { subtotal: number; desconto: number; taxaEntrega: number; total: number };
  pagamentos: Array<{ forma: FormaPagamento; valor: number; troco: number }>;
}

export interface DashboardOperacional {
  estoqueBaixo:number;
  caixaAberto:boolean;
  caixaAbertoEm:string|null;
}
export interface Dashboard {
  vendasHorasHoje?: Array<{data:string;faturamento:number;quantidade:number}>;
  vendasDiasMes?: Array<{data:string;faturamento:number;quantidade:number}>;
  pagamentosHoje?: Array<{formaPagamento:FormaPagamento;valor:number}>;
  pagamentos7Dias?: Array<{formaPagamento:FormaPagamento;valor:number}>;
  alertas?: {estoqueBaixo:number;lotesVencidos:number|null;lotesAVencer:number|null;entregasPendentes:number|null;clientesComVasilhames:number|null};
  vendasUltimos7Dias?: Array<{ data: string; faturamento: number; quantidade: number }>;
  pagamentosMes?: Array<{ formaPagamento: FormaPagamento; valor: number }>;
  faturamentoHoje: number;
  totalVendasHoje: number;
  faturamentoMes: number;
  totalVendasMes: number;
  totalFiadoAReceber: number;
  totalClientesDevedores: number;
  topProdutosMaisVendidos: Array<{
    produto: Produto | null;
    quantidadeVendida: number;
    totalArrecadado: number;
  }>;
  caixasAtivos: Caixa[];
}

const obter = async <T>(url: string): Promise<T> =>
  (await api.get<T>(url)).data;

export const bebfy = {
  dashboard: () => obter<Dashboard>('/relatorios/dashboard'),
  dashboardOperacional: () => obter<DashboardOperacional>('/relatorios/dashboard/operacional'),
  produtos: {
    listar: () => obter<Produto[]>('/produtos'),
    buscar: (q: string) => api.get<Produto[]>('/produtos/buscar', { params: { q } }).then(r => r.data),
    codigoBarras: (codigo: string) => obter<Produto>(`/produtos/codigo-barras/${encodeURIComponent(codigo)}`),
    detalhe: (id: number) => obter<Produto>(`/produtos/${id}`),
  },
  clientes: {
    listar: () => obter<Cliente[]>('/clientes'),
    detalhe: (id: string) => obter<Cliente>(`/clientes/${encodeURIComponent(id)}`),
  },
  caixa: {
    listar: () => obter<Caixa[]>('/caixa'),
    abertoPorOperador: (id: string) =>
      obter<Caixa|null>(`/caixa/aberto/operador/${encodeURIComponent(id)}`),
    abrir: (dados: { operadorId: string; saldoInicial: number; depositoId?:string }) =>
      api.post<Caixa>('/caixa/abrir', dados).then(r => r.data),
    fechar: (id: string, saldoFinalFisico?: number) =>
      api.patch<Caixa>(`/caixa/${encodeURIComponent(id)}/fechar`, { saldoFinalFisico }).then(r => r.data),
    extrato: (id: string) => obter<Record<string, unknown>>(`/caixa/${encodeURIComponent(id)}/extrato`),
  },
  vendas: {
    listar: () => obter<Venda[]>('/vendas'),
    detalhe: (id: string) => obter<Venda>(`/vendas/${encodeURIComponent(id)}`),
    registrar: (dados: NovaVenda) => api.post<Venda>('/vendas', dados).then(r => r.data),
    cancelar: (id: string) => api.post<Venda>(`/vendas/${encodeURIComponent(id)}/cancelar`).then(r => r.data),
    comprovante: (id: string) => obter<ComprovanteNaoFiscal>(
      `/vendas/${encodeURIComponent(id)}/comprovante`,
    ),
  },
};
