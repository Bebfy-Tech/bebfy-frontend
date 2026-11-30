import {api} from './api';
export type ItemCotacao={produtoId:number;unidades:number;nome:string;unidade:string};
export type Proposta={id:string;fornecedorId:string;fornecedorNome:string;itens:(ItemCotacao&{custoUnitario:number})[];total:string;frete:string;desconto:string;entregaEm:string|null;validadeAte:string|null;condicaoPagamento:string|null;observacao:string|null};
export type Cotacao={id:string;titulo:string;status:string;revisao:number;itens:ItemCotacao[];propostas:Proposta[];compraId:string|null;propostaEscolhidaId:string|null;motivo:string|null;criadoEm:string};
export type Reposicao={id:number;nome:string;unidadeMedida:string;fisico:number;disponivel:number;emCompra:number;minimo:number;maximo:number|null;projetado:number;sugerido:number};
export type Indicador={fornecedorId:string;nome:string;pedidos:number;completos:number;avaliaveis:number;pontualidade:number|null;atendimento:number|null;valorRecebido:string};
export type Pagina<T>={total:number;pagina:number;limite:number;itens:T[]};
export const raiz='/compras-avancadas';
export const cotacaoUrl=(id:string)=>raiz+'/cotacoes/'+encodeURIComponent(id);
export const avancadasApi={
 cotacoes:(pagina:number)=>api.get<Pagina<Cotacao>>(raiz+'/cotacoes',{params:{pagina}}).then(r=>r.data),
 ficha:(id:string)=>api.get<Cotacao>(cotacaoUrl(id)).then(r=>r.data),
 reposicao:(pagina:number,q:string)=>api.get<Pagina<Reposicao>>(raiz+'/reposicao',{params:{pagina,q}}).then(r=>r.data),
 fornecedores:()=>api.get<{dias:number;limitado:boolean;itens:Indicador[]}>(raiz+'/fornecedores').then(r=>r.data),
 criar:(dto:{titulo:string;observacao:string;itens:{produtoId:number;unidades:number}[]})=>api.post<Cotacao>(raiz+'/cotacoes',dto).then(r=>r.data),
 acao:(id:string,acao:string,dto:unknown)=>api.post<Cotacao>(cotacaoUrl(id)+'/'+acao,dto).then(r=>r.data)
};
export const statusCotacao:Record<string,string>={ABERTA:'Aberta',CONVERTIDA:'Pedido gerado',CANCELADA:'Cancelada'};
export const fmt=(n:number)=>n.toLocaleString('pt-BR');
