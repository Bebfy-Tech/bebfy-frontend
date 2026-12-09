import {api} from './api';
import type {Pagina} from './comercial';
export type FaseOperacional='AGUARDANDO'|'SEPARACAO'|'CONFERENCIA'|'CONFERIDO'|'EXPEDIDO';
export type AcaoOperacional='INICIAR'|'SEPARAR'|'ENVIAR_CONFERENCIA'|'CONFERIR'|'FINALIZAR_CONFERENCIA'|'DEVOLVER_SEPARACAO'|'REABRIR';
export type LinhaOperacional={id:string;produtoId:number;produtoNome:string;embalagemNome:string;unidades:number;separadas:number;conferidas:number};
export type ModalidadeOperacional='ENTREGA'|'RETIRADA';
export type FiltroPreparacao=FaseOperacional|'TODOS'|'PRONTO'|'VENCIDOS';
export type FiltroModalidade=ModalidadeOperacional|'TODAS';
export type FilaPreparacao=Pagina<PedidoOperacional>&{contagens?:Record<FiltroPreparacao,number>};
export type PedidoOperacional={conferenciaIndividualPermitida?:boolean;horarioRetiradaSolicitado?:string|null;vagaConfirmada?:boolean;modalidade:ModalidadeOperacional;retiradaRecebedor:string|null;id:string;revisao:number;faseOperacional:FaseOperacional;reservaAte:string|null;depositoId:string;clienteNome:string;criadoEm:string;separadorId:string|null;conferenteId:string|null;carregamentoEm:string|null;carregamentoPor:string|null;expedidoEm:string|null;expedidoPor:string|null;itens:LinhaOperacional[]};
export type LoteSugerido={loteId:number;numeroLote:string|null;dataVencimento:string|null;quantidade:number};
export type ItemExpedicao={id:string;produtoId:number;produtoNome:string;embalagemNome:string;unidades:number;conferidas:number;lotesSugeridos:LoteSugerido[];semLote:number};
export type LinhaCarga={itemId:string;loteId:number|null;quantidade:number};
export type ContaExpedicao={id:string;status:'PENDENTE'|'PAGO'|'CANCELADO';valor:string;valorBaixado:string;dataVencimento:string};
export type PreviaExpedicao={terceiroRetiradaAutorizado?:string|null;atendimento?:{endereco:string;valores:{subtotalProdutos:string;frete:string;total:string}|null}|null;modalidade:ModalidadeOperacional;retiradaRecebedor:string|null;id:string;revisao:number;deposito:{id:string;nome:string;codigo:string};clienteNome:string;enderecoEntrega:string|null;reservaAte:string|null;geradoEm:string|null;pagamento:string;natureza:'SUGESTAO_SEM_BAIXA'|'EXPEDIDO';carregamentoEm:string|null;carregamentoPor:string|null;expedidoEm?:string|null;expedidoPor?:string|null;carregamentoItens:ItemExpedicao[]|null;conta:ContaExpedicao|null;itens:ItemExpedicao[]};
export const operacaoApi={
 confirmarCarregamento:(p:PreviaExpedicao,linhas:LinhaCarga[])=>api.post('/atacado/operacao/'+encodeURIComponent(p.id)+'/carregamento',{revisao:p.revisao,linhas}).then(r=>r.data),
 prepararRecebimento:(p:PreviaExpedicao)=>api.post<ContaExpedicao>('/atacado/operacao/'+encodeURIComponent(p.id)+'/recebimento',{revisao:p.revisao}).then(r=>r.data),
 expedir:(p:PreviaExpedicao)=>api.post('/atacado/operacao/'+encodeURIComponent(p.id)+'/expedir',{revisao:p.revisao}).then(r=>r.data),
 retirar:(p:PreviaExpedicao,recebedor:string,codigo:string)=>api.post('/atacado/operacao/'+encodeURIComponent(p.id)+'/retirada',{revisao:p.revisao,recebedor,confirmacaoPresencial:true,codigo}).then(r=>r.data),
 previaExpedicao:(id:string)=>api.get<PreviaExpedicao>('/atacado/operacao/'+encodeURIComponent(id)+'/expedicao').then(r=>r.data),
 fila:(pagina=1,fase:FiltroPreparacao='TODOS',modalidade:FiltroModalidade='TODAS')=>api.get<FilaPreparacao>('/atacado/operacao',{params:{pagina,fase,modalidade}}).then(r=>r.data),
 agir:(p:PedidoOperacional,acao:AcaoOperacional,extra:{linhas?:{id:string;quantidade:number}[];motivo?:string;confirmacaoIndividual?:true}={})=>api.post<{id:string;faseOperacional:FaseOperacional;revisao:number}>('/atacado/operacao/'+encodeURIComponent(p.id)+'/acao',{revisao:p.revisao,acao,...extra}).then(r=>r.data)
};
