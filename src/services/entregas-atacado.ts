import {api} from './api';
import type {Carga,Parada} from './cargas-atacado';
import type {Pagina} from './comercial';
export const motivosEntrega={CLIENTE_AUSENTE:'Cliente ausente',ENDERECO_INCORRETO:'Endereço incorreto',RECUSA:'Recusa da mercadoria',ACESSO_IMPEDIDO:'Acesso impedido',AVARIA:'Avaria',OUTRO:'Outro motivo'} as const;
export const tiposOcorrencia={ATRASO:'Atraso',ENDERECO:'Endereço',AVARIA:'Avaria',DIVERGENCIA:'Divergência',CLIENTE:'Cliente',OUTRO:'Outro'} as const;
export type Motivo=keyof typeof motivosEntrega;
export type TipoOcorrencia=keyof typeof tiposOcorrencia;
export type Ocorrencia={id:string;tipo:TipoOcorrencia;descricao:string;criadoPor:string;criadoEm:string};
export type ParadaEntrega=Parada&{statusEntrega:'PENDENTE'|'ENTREGUE'|'FRUSTRADA';revisao:number;entregaEm:string|null;entregaPor:string|null;recebedor:string|null;motivoFrustrada:Motivo|null;observacaoEntrega:string|null;ocorrencias:Ocorrencia[]};
export type Indicadores={pendentes:number;entregues:number;frustradas:number};
export type RotaEntrega=Omit<Carga,'paradas'|'status'>&{status:'EM_ROTA'|'CONCLUIDA';paradas:ParadaEntrega[];concluidoEm:string|null;concluidoPor:string|null;resumo:Indicadores&{total:number;ocorrencias:number}};
export type Resultado={revisao:number;statusEntrega:'ENTREGUE';recebedor:string;observacao:string|null}|{revisao:number;statusEntrega:'FRUSTRADA';motivo:Motivo;observacao:string};
export type Filtros={pagina:number;q?:string;status?:'EM_ROTA'|'CONCLUIDA';motoristaId?:string;veiculoId?:string;clienteId?:string};
const base='/atacado/entregas';
const url=(id:string)=>base+'/'+encodeURIComponent(id);
const parada=(id:string,p:string)=>url(id)+'/paradas/'+encodeURIComponent(p);
export const entregaAtacadoApi={
 listar:(params:Filtros)=>api.get<Pagina<RotaEntrega>&{indicadores:Indicadores}>(base,{params}).then(r=>r.data),
 detalhe:(id:string)=>api.get<RotaEntrega>(url(id)).then(r=>r.data),
 registrar:(id:string,p:string,d:Resultado)=>api.post<RotaEntrega>(parada(id,p)+'/resultado',d).then(r=>r.data),
 ocorrencia:(id:string,p:string,d:{revisao:number;tipo:TipoOcorrencia;descricao:string})=>api.post<RotaEntrega>(parada(id,p)+'/ocorrencias',d).then(r=>r.data),
 concluir:(c:RotaEntrega)=>api.post<RotaEntrega>(url(c.id)+'/concluir',{revisao:c.revisao}).then(r=>r.data)
};
