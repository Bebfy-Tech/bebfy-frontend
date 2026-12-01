import {api} from './api';
import type {Pagina} from './comercial';
export type FaseOperacional='AGUARDANDO'|'SEPARACAO'|'CONFERENCIA'|'CONFERIDO';
export type AcaoOperacional='INICIAR'|'SEPARAR'|'ENVIAR_CONFERENCIA'|'CONFERIR'|'FINALIZAR_CONFERENCIA'|'DEVOLVER_SEPARACAO'|'REABRIR';
export type LinhaOperacional={id:string;produtoId:number;produtoNome:string;embalagemNome:string;unidades:number;separadas:number;conferidas:number};
export type PedidoOperacional={id:string;revisao:number;faseOperacional:FaseOperacional;reservaAte:string|null;depositoId:string;clienteNome:string;criadoEm:string;separadorId:string|null;conferenteId:string|null;itens:LinhaOperacional[]};
export type LoteSugerido={loteId:number;numeroLote:string|null;dataVencimento:string|null;quantidade:number};
export type ItemExpedicao={id:string;produtoId:number;produtoNome:string;embalagemNome:string;unidades:number;conferidas:number;lotesSugeridos:LoteSugerido[];semLote:number};
export type PreviaExpedicao={id:string;revisao:number;deposito:{id:string;nome:string;codigo:string};clienteNome:string;enderecoEntrega:string|null;reservaAte:string;geradoEm:string;natureza:'SUGESTAO_SEM_BAIXA';itens:ItemExpedicao[]};
export const operacaoApi={
 previaExpedicao:(id:string)=>api.get<PreviaExpedicao>('/atacado/operacao/'+encodeURIComponent(id)+'/expedicao').then(r=>r.data),
 fila:(pagina=1)=>api.get<Pagina<PedidoOperacional>>('/atacado/operacao',{params:{pagina}}).then(r=>r.data),
 agir:(p:PedidoOperacional,acao:AcaoOperacional,extra:{linhas?:{id:string;quantidade:number}[];motivo?:string}={})=>api.post<{id:string;faseOperacional:FaseOperacional;revisao:number}>('/atacado/operacao/'+encodeURIComponent(p.id)+'/acao',{revisao:p.revisao,acao,...extra}).then(r=>r.data)
};
