import {api} from './api';
import type {Pagina} from './comercial';
export type ItemOrcamento={produtoId:number;embalagemId:string|null;quantidade:number;descontoPercentual:number};
export type ItemNegociado=Omit<ItemOrcamento,'descontoPercentual'>&{produtoNome:string;embalagemNome:string;unidades:number;fator:number;precoUnitario:string;total:string;descontoPercentual:string};
export type Condicoes={agendaRetiradaConfirmada?:string;entregaPortal?:{modalidade:'ENTREGA'|'RETIRADA';endereco:string;horarioRetiradaSolicitado?:string;preparacaoRetiradaMinutos?:number};enderecoId?:string|null;enderecoNome?:string|null;clienteNome:string;clienteId:string;tabelaId:string;vendedorNome:string|null;pagamento:'AVISTA'|'PRAZO';prazoDias:number;enderecoEntrega:string|null};
export type OrcamentoDados={perfilId:string;enderecoId?:string|null;validadeAte:string;itens:ItemOrcamento[];observacao:string|null;pagamento:'AVISTA'|'PRAZO'};
export type Orcamento={id:string;perfilId:string;revisao:number;status:'ABERTO'|'CONVERTIDO'|'CANCELADO';validadeAte:string;itens:ItemNegociado[];condicoes:Condicoes;total:string;observacao:string|null;criadoEm:string;pedido?:{id:string;status:string}|null};
export type Pedido={id:string;perfilId:string;orcamentoId:string;status:'RASCUNHO'|'RESERVADO'|'CANCELADO'|'EXPIRADO'|'EXPEDIDO';revisao:number;depositoId:string|null;reservaAte:string|null;condicoes:Condicoes;total:string;valorPrazo:string;criadoEm:string;itens?:{id:string;produtoId:number;unidades:number;snapshot:ItemNegociado;total:string}[];_count?:{itens:number}};
const get=<T>(url:string,params?:object)=>api.get<T>('/atacado/'+url,{params}).then(r=>r.data);
const post=<T>(url:string,d:unknown)=>api.post<T>('/atacado/'+url,d).then(r=>r.data);
export const pedidosApi={
 orcamentos:(pagina=1)=>get<Pagina<Orcamento>>('orcamentos',{pagina}),
 orcamento:(id:string)=>get<Orcamento>('orcamentos/'+id),
 salvar:(d:OrcamentoDados,o?:Orcamento)=>o?api.patch<Orcamento>('/atacado/orcamentos/'+o.id,{...d,revisao:o.revisao}).then(r=>r.data):post<Orcamento>('orcamentos',d),
 cancelarOrcamento:(o:Orcamento,motivo:string)=>post<Orcamento>('orcamentos/'+o.id+'/cancelar',{revisao:o.revisao,motivo}),
 converter:(o:Orcamento)=>post<Pedido>('orcamentos/'+o.id+'/converter',{revisao:o.revisao}),
 pedidos:(pagina=1)=>get<Pagina<Pedido>>('pedidos',{pagina}),
 pedido:(id:string)=>get<Pedido>('pedidos/'+id),
 confirmarAgenda:(p:Pedido)=>post<Pedido>('pedidos/'+p.id+'/confirmar-agenda-retirada',{revisao:p.revisao}),
 aprovar:(p:Pedido,depositoId:string,horas:number)=>post<Pedido>('pedidos/'+p.id+'/aprovar',{revisao:p.revisao,depositoId,horas}),
 cancelar:(p:Pedido,motivo:string)=>post<Pedido>('pedidos/'+p.id+(p.status==='RESERVADO'?'/liberar':'/cancelar'),{revisao:p.revisao,motivo}),
 expirar:(p:Pedido)=>post<Pedido>('pedidos/'+p.id+'/expirar',{revisao:p.revisao})
};
