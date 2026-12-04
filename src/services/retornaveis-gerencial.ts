import {api} from './api';
import type {TipoVasilhame} from './vasilhames';
export const faixasRetorno={semData:'Sem data',ate30:'Até 30 dias',de31a60:'31–60 dias',de61a90:'61–90 dias',acima90:'Acima de 90 dias'} as const;
export type Faixa=keyof typeof faixasRetorno;
export type Faixas=Record<Faixa,number>;
export type ClientePosse={id:string;nome:string;codigoCliente:number;ativo:boolean;telefone:string|null;cascosEmPosse:number};
export type Posse={total:number;legado:number;tipos:{tipoVasilhameId:number;nome:string;quantidade:number;faixas:Faixas;diasMaior:number|null}[];faixas:Faixas;metodo:string};
export type LinhaPosse={cliente:ClientePosse;resultado:Posse|null;inconsistencia:string|null};
export type Filtros={q:string;tipo?:number|'LEGADO';faixa?:Faixa;situacao:'ATIVOS'|'INATIVOS'|'TODOS';inconsistentes:'SIM'|'NAO'|'TODOS'};
type Pagina<T>={total:number;pagina:number;limite:number;itens:T[]};
export type Painel=Pagina<LinhaPosse&{quantidadeFiltrada:number|null;faixasFiltradas:Faixas|null}>&{indicadores:{clientesComPosse:number;unidades:number;inconsistentes:number;faixas:Faixas};referenciaEm:string;tipos:TipoVasilhame[]};
export type Status='ABERTO'|'RESOLVIDO'|'CANCELADO';
export type Canal='WHATSAPP'|'TELEFONE'|'PRESENCIAL'|'EMAIL'|'OUTRO';
export type EventoTipo='CONTATO'|'REAGENDAMENTO'|'RESOLUCAO'|'CANCELAMENTO';
export type Acompanhamento={id:string;clienteId:string;tipoVasilhameId:number|null;quantidadeInicial:number;prazo:string;status:Status;revisao:number;criadoPor:string;criadoEm:string;encerradoPor:string|null;encerradoEm:string|null;cliente:Omit<ClientePosse,'cascosEmPosse'>;tipoVasilhame:TipoVasilhame|null;atrasado?:boolean};
export type Evento={id:string;tipo:EventoTipo|'ABERTURA';canal:Canal|null;observacao:string;prazoAnterior:string|null;prazoNovo:string|null;saldoObservado:number;atorId:string;criadoEm:string};
export type Detalhe={acompanhamento:Acompanhamento;gestor:boolean;saldoAtual:number|null;inconsistencia:string|null;atrasado:boolean;historico:Pagina<Evento>};
export type DadosEvento={revisao:number;observacao:string}&({tipo:'CONTATO';canal:Canal}|{tipo:'REAGENDAMENTO';prazo:string}|{tipo:'RESOLUCAO'|'CANCELAMENTO'});
const base='/produtos/vasilhames',ac=base+'/acompanhamentos';
export const retornaveisApi={
 painel:(pagina:number,f:Filtros)=>api.get<Painel>(base+'/gerencial',{params:{pagina,...f}}).then(r=>r.data),
 posse:(id:string)=>api.get<LinhaPosse&{referenciaEm:string}>(base+'/cliente/'+encodeURIComponent(id)+'/posse').then(r=>r.data),
 listar:(pagina:number,q:string,status?:Status|'ATRASADO',clienteId?:string)=>api.get<Pagina<Acompanhamento>&{gestor:boolean}>(ac,{params:{pagina,q,status,clienteId}}).then(r=>r.data),
 detalhe:(id:string,pagina=1)=>api.get<Detalhe>(ac+'/'+encodeURIComponent(id),{params:{pagina}}).then(r=>r.data),
 abrir:(d:{clienteId:string;tipoVasilhameId:number|null;prazo:string;observacao:string})=>api.post<Acompanhamento>(ac,d).then(r=>r.data),
 evento:(id:string,d:DadosEvento)=>api.post<Acompanhamento>(ac+'/'+encodeURIComponent(id)+'/eventos',d).then(r=>r.data)
};
