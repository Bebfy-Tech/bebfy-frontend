import {api} from './api';
import type {Pagina} from './comercial';
export const motivosDevolucao={ENTREGA_FRUSTRADA:'Entrega frustrada',AVARIA:'Avaria',DIVERGENCIA:'Divergência',RECUSA_PARCIAL:'Recusa parcial',ACORDO_COMERCIAL:'Acordo comercial',OUTRO:'Outro motivo'} as const;
export const destinosDevolucao={DISPONIVEL:'Disponível',AVARIA:'Avariada',QUARENTENA:'Quarentena'} as const;
export type Motivo=keyof typeof motivosDevolucao;
export type Destino=keyof typeof destinosDevolucao;
export type LinhaDevolucao={itemId:string;loteId:number|null;quantidade:number;destino:Destino};
export type LinhaExpedida={itemId:string;produtoId:number;loteId:number|null;numeroLote:string|null;dataVencimento:string|null;produtoNome:string;totalItem:string;unidadesItem:number;quantidade:number};
export type Financeiro={valorProdutos?:string;freteDevolvido?:string;contaId:string;valorAnterior:string;valorBaixado:string;valorAtual:string;reduzido:string;reembolso:string;contaPagarId:string|null};
export type RegistroDevolucao={id:string;pedidoId:string;paradaId:string|null;motivo:Motivo;observacao:string;status:'CONFERIDA'|'APLICADA'|'CANCELADA';linhas:(LinhaExpedida&LinhaDevolucao)[];valor:string;criadoEm:string;criadoPor:string;aplicadoEm:string|null;aplicadoPor:string|null;financeiro:Financeiro|null;revisao:number};
export type ParadaResumo={id:string;pedidoId:string;statusEntrega:'ENTREGUE'|'FRUSTRADA'|'RETIRADA';snapshotPedido:{clienteNome:string;enderecoEntrega?:string|null;entregaPortal?:{endereco:string}};carga:{descricao:string}|null;devolucoes:Pick<RegistroDevolucao,'id'|'status'|'valor'|'criadoEm'>[]};
export type ParadaDetalhe=Omit<ParadaResumo,'devolucoes'>&{gestor:boolean;deposito:{id:string;nome:string;ativo:boolean}|null;linhas:(LinhaExpedida&{disponivel:number})[];devolucoes:RegistroDevolucao[]};
export type OrigemDevolucao='ENTREGA'|'RETIRADA';
export type DadosDevolucao=({paradaId:string}|{pedidoId:string})&{chaveOperacao:string;motivo:Motivo;observacao:string;linhas:LinhaDevolucao[]};
const base='/atacado/devolucoes';
const raiz=(origem:OrigemDevolucao)=>base+(origem==='RETIRADA'?'/retiradas':'');
export const devolucaoApi={
 listar:(pagina=1,q='',origem:OrigemDevolucao='ENTREGA')=>api.get<Pagina<ParadaResumo>>(raiz(origem),{params:{pagina,q}}).then(r=>r.data),
 consultar:(id:string,origem:OrigemDevolucao='ENTREGA')=>api.get<ParadaDetalhe>(base+(origem==='RETIRADA'?'/retiradas/':'/paradas/')+encodeURIComponent(id)).then(r=>r.data),
 conferir:(d:DadosDevolucao)=>api.post<RegistroDevolucao>(raiz('pedidoId' in d?'RETIRADA':'ENTREGA'),d).then(r=>r.data),
 aplicar:(d:RegistroDevolucao)=>api.post<RegistroDevolucao>(raiz(d.paradaId===null?'RETIRADA':'ENTREGA')+'/'+encodeURIComponent(d.id)+'/aplicar',{revisao:d.revisao}).then(r=>r.data),
 cancelar:(d:RegistroDevolucao,motivo:string)=>api.post<RegistroDevolucao>(raiz(d.paradaId===null?'RETIRADA':'ENTREGA')+'/'+encodeURIComponent(d.id)+'/cancelar',{revisao:d.revisao,motivo}).then(r=>r.data)
};
