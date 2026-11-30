import {api} from './api';
export type Deposito={id:string;codigo:string;nome:string;endereco:string|null;responsavel:string|null;principal:boolean;ativo:boolean;permiteVenda:boolean;permiteCompra:boolean;quantidade:number;reservada:number;avariada:number;quarentena:number;valor?:string|number|null};
export type Saldo={depositoId:string;produtoId:number;quantidade:number;reservada:number;avariada:number;quarentena:number;minimo:number|null;maximo:number|null;vencidos:number;aVencer:number;disponivelVenda:number;disponivel:number;deposito:{id:string;nome:string;codigo:string};produto:{id:number;nome:string;codigoBarras:string|null;estoqueMinimo:number;precoCusto?:string|number}};
export type Resumo={depositosAtivos:number;fisico:number;reservado:number;avariado:number;quarentena:number;disponivel:number;emTransito:number;pendentes:number;valorEstoque:string|number|null;depositos:Deposito[]};
export type Transferencia={id:string;origemId:string;destinoId:string;origem:{nome:string;codigo:string};destino:{nome:string;codigo:string};status:string;observacao?:string|null;atualizadoEm:string;criadoEm:string;itens:{produtoId:number;quantidade:number;recebida:number;produto:{id:number;nome:string}}[];eventos?:{id:string;acao:string;funcionarioId:string;criadoEm:string;detalhes?:unknown}[]};
export type Pagina<T>={itens:T[];total:number;pagina:number;limite:number};
export type PosicaoVenda={depositoId:string;nome:string;saldos:{produtoId:number;disponivel:number}[]};
export type PosicaoAjuste={depositoId:string;produtoId:number;quantidade:number;reservada:number;avariada:number;quarentena:number;minimo:number|null;maximo:number|null;disponivel:number;lotes:{id:number;numeroLote:string|null;quantidade:number;avariada:number;quarentena:number;dataVencimento:string|null}[]};
export const depositoApi={
 posicaoVenda:(caixaId:string)=>api.get<PosicaoVenda>('/depositos/posicao-venda/'+encodeURIComponent(caixaId)).then(r=>r.data),
 posicaoAjuste:(id:string,produtoId:number)=>api.get<PosicaoAjuste>('/depositos/posicao-ajuste/'+encodeURIComponent(id)+'/'+produtoId).then(r=>r.data),
 listar:()=>api.get<Deposito[]>('/depositos').then(r=>r.data),
 resumo:()=>api.get<Resumo>('/depositos/resumo').then(r=>r.data),
 saldos:(params:{depositoId?:string;q?:string;pagina?:number})=>api.get<Pagina<Saldo>>('/depositos/saldos',{params}).then(r=>r.data),
 transferencias:(pagina:number)=>api.get<Pagina<Transferencia>>('/depositos/transferencias',{params:{pagina}}).then(r=>r.data),
 detalhe:(id:string)=>api.get<Transferencia>('/depositos/transferencias/'+id).then(r=>r.data),
};