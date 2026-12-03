import {api} from './api';
import type {Pagina} from './comercial';
export const motivosDevolucao={ENTREGA_FRUSTRADA:'Entrega frustrada',AVARIA:'Avaria',DIVERGENCIA:'Divergência',RECUSA_PARCIAL:'Recusa parcial',ACORDO_COMERCIAL:'Acordo comercial',OUTRO:'Outro motivo'} as const;
export const destinosDevolucao={DISPONIVEL:'Disponível',AVARIA:'Avariada',QUARENTENA:'Quarentena'} as const;
export type Motivo=keyof typeof motivosDevolucao;
export type Destino=keyof typeof destinosDevolucao;
export type LinhaDevolucao={itemId:string;loteId:number|null;quantidade:number;destino:Destino};
export type LinhaExpedida={itemId:string;produtoId:number;loteId:number|null;numeroLote:string|null;dataVencimento:string|null;produtoNome:string;totalItem:string;unidadesItem:number;quantidade:number};
export type Financeiro={contaId:string;valorAnterior:string;valorBaixado:string;valorAtual:string;reduzido:string;reembolso:string;contaPagarId:string|null};
export type RegistroDevolucao={id:string;pedidoId:string;paradaId:string;motivo:Motivo;observacao:string;status:'CONFERIDA'|'APLICADA'|'CANCELADA';linhas:(LinhaExpedida&LinhaDevolucao)[];valor:string;criadoEm:string;criadoPor:string;aplicadoEm:string|null;aplicadoPor:string|null;financeiro:Financeiro|null;revisao:number};
export type ParadaResumo={id:string;pedidoId:string;statusEntrega:'ENTREGUE'|'FRUSTRADA';snapshotPedido:{clienteNome:string;enderecoEntrega:string};carga:{descricao:string};devolucoes:Pick<RegistroDevolucao,'id'|'status'|'valor'|'criadoEm'>[]};
export type ParadaDetalhe=Omit<ParadaResumo,'devolucoes'>&{gestor:boolean;deposito:{id:string;nome:string;ativo:boolean}|null;linhas:(LinhaExpedida&{disponivel:number})[];devolucoes:RegistroDevolucao[]};
export type DadosDevolucao={paradaId:string;chaveOperacao:string;motivo:Motivo;observacao:string;linhas:LinhaDevolucao[]};
const base='/atacado/devolucoes';
export const devolucaoApi={
 listar:(pagina=1,q='')=>api.get<Pagina<ParadaResumo>>(base,{params:{pagina,q}}).then(r=>r.data),
 consultar:(id:string)=>api.get<ParadaDetalhe>(base+'/paradas/'+encodeURIComponent(id)).then(r=>r.data),
 conferir:(d:DadosDevolucao)=>api.post<RegistroDevolucao>(base,d).then(r=>r.data),
 aplicar:(d:RegistroDevolucao)=>api.post<RegistroDevolucao>(base+'/'+encodeURIComponent(d.id)+'/aplicar',{revisao:d.revisao}).then(r=>r.data),
 cancelar:(d:RegistroDevolucao,motivo:string)=>api.post<RegistroDevolucao>(base+'/'+encodeURIComponent(d.id)+'/cancelar',{revisao:d.revisao,motivo}).then(r=>r.data)
};
