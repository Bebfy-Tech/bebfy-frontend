import {api} from './api';
import type {Pagina} from './comercial';
export type FaseOperacional='AGUARDANDO'|'SEPARACAO'|'CONFERENCIA'|'CONFERIDO';
export type AcaoOperacional='INICIAR'|'SEPARAR'|'ENVIAR_CONFERENCIA'|'CONFERIR'|'FINALIZAR_CONFERENCIA'|'DEVOLVER_SEPARACAO'|'REABRIR';
export type LinhaOperacional={id:string;produtoId:number;produtoNome:string;embalagemNome:string;unidades:number;separadas:number;conferidas:number};
export type PedidoOperacional={id:string;revisao:number;faseOperacional:FaseOperacional;reservaAte:string|null;depositoId:string;clienteNome:string;criadoEm:string;separadorId:string|null;conferenteId:string|null;itens:LinhaOperacional[]};
export const operacaoApi={
 fila:(pagina=1)=>api.get<Pagina<PedidoOperacional>>('/atacado/operacao',{params:{pagina}}).then(r=>r.data),
 agir:(p:PedidoOperacional,acao:AcaoOperacional,extra:{linhas?:{id:string;quantidade:number}[];motivo?:string}={})=>api.post<{id:string;faseOperacional:FaseOperacional;revisao:number}>('/atacado/operacao/'+encodeURIComponent(p.id)+'/acao',{revisao:p.revisao,acao,...extra}).then(r=>r.data)
};
