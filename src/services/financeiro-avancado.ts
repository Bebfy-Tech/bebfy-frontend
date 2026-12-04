import {api} from './api';
export type Faixa='A_VENCER'|'HOJE'|'ATE_30'|'DE_31_A_60'|'DE_61_A_90'|'ACIMA_90';
export type Tipo='PAGAR'|'RECEBER';
export type Total={quantidade:number;valor:string};
export type Projecao={referencia:string;dias:number;ate:string;carteira:{pagar:(Total&{faixa:Faixa})[];receber:(Total&{faixa:Faixa})[]};totais:{pagar:Total;receber:Total};vencidos:{pagar:Total;receber:Total};aposHorizonte:{pagar:Total;receber:Total};projecao:{data:string;pagar:Total;receber:Total;liquido:string;acumulado:string}[];liquidoHorizonte:string;inconsistencias:{id:string;tipo:Tipo;motivo:string}[];completo:boolean;inadimplencia:{percentualSaldoVencido:string|null;clientesComAtraso:number;semCliente:Total;maioresSaldos:{id:string;nome:string;codigo:number;quantidade:number;valor:string}[]}};
export type Titulo={id:string;tipo:Tipo;descricao:string;categoria:string;valor:string;valorBaixado:string;saldo:string|null;dataVencimento:string;faixa:Faixa;diasAtraso:number;contraparte:{id:string;nome:string;codigo:number}|null;inconsistencia:string|null;parcela:number|null;totalParcelas:number|null};
export type Pagina<T>={referencia:string;pagina:number;limite:number;total:number;itens:T[]};
export type Carteira=Pagina<Titulo>&{indicadores:Total&{inconsistencias:number}};
export type StatusRecebivel='PENDENTE'|'ATRASADO'|'CONCILIADO'|'SEM_PREVISAO'|'SEM_LIQUIDO'|'INCONSISTENTE';
export type Forma='CARTAO_CREDITO'|'CARTAO_DEBITO'|'PIX';
export type RecebivelGerencial={id:string;fonte:'VENDA'|'FIADO';descricao:string;formaBase:Forma;forma:string;parcelas:number;operadora:string|null;conta:string|null;data:string;previsao:string|null;bruto:string;taxa:string|null;liquido:string|null;conciliado:string;saldo:string|null;status:StatusRecebivel};
export type Recebiveis=Pagina<RecebivelGerencial>&{inicio:string;fim:string;indicadores:{bruto:string;taxasConhecidas:string;liquidoConhecido:string;conciliado:string;saldoConhecido:string;saldoAtrasado:string;semLiquido:number;semTaxa:number;semPrevisao:number;inconsistentes:number}};
const root='/financeiro/avancado';
export const financeiroAvancadoApi={
 projecao:(dias:number)=>api.get<Projecao>(root+'/projecao',{params:{dias}}).then(r=>r.data),
 carteira:(f:{tipo:Tipo;pagina:number;faixa?:Faixa;q:string})=>api.get<Carteira>(root+'/carteira',{params:f}).then(r=>r.data),
 recebiveis:(f:{inicio:string;fim:string;pagina:number;forma?:Forma;status?:StatusRecebivel;q:string})=>api.get<Recebiveis>(root+'/recebiveis',{params:f}).then(r=>r.data)
};
