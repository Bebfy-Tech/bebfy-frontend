import {api} from './api';
export type Condicao='NOVO'|'BOM'|'REGULAR'|'AVARIADO'|'INUTILIZAVEL';
export type StatusBem='DISPONIVEL'|'CEDIDO'|'MANUTENCAO'|'INATIVO'|'PERDIDO';
export type StatusContrato='ATIVO'|'DEVOLVIDO'|'PERDIDO';
export type StatusManutencao='ABERTA'|'CONCLUIDA'|'CANCELADA';
export type Pagina<T>={total:number;pagina:number;limite:number;itens:T[]};
export type ClienteComodato={id:string;codigoCliente:number;nome:string;cpfCnpj:string|null;endereco:string|null;telefone:string|null;ativo:boolean};
export type Ficha={patrimonio:string;tipo:string;marca:string|null;modelo:string|null;numeroSerie:string|null;descricao:string|null;valorReferencia:string|null;condicao:Condicao};
export type Equipamento=Ficha&{id:string;status:StatusBem;revisao:number;criadoEm:string;contratos?:{id:string;cliente:{id:string;nome:string};vencimento:string|null}[];manutencoes?:{id:string;previsao:string|null}[]};
export type SnapshotEntrega={empresa:{nomeFantasia:string;razaoSocial:string|null;cnpj:string|null};cliente:ClienteComodato;equipamento:Equipamento;inicio:string;vencimento:string|null;enderecoInstalacao:string;recebedor:string;observacao:string|null};
export type SnapshotEncerramento={equipamento:Equipamento;cliente:ClienteComodato;inicio:string;vencimento:string|null;encerradoEm:string;condicao:Condicao|null;motivo:string;tipo:'DEVOLVIDO'|'PERDIDO';atorId:string};
export type Contrato={id:string;equipamentoId:string;clienteId:string;equipamento:Equipamento;cliente:ClienteComodato;inicio:string;vencimento:string|null;status:StatusContrato;revisao:number;enderecoInstalacao:string;recebedor:string;observacao:string|null;condicaoEntrega:Condicao;snapshotEntrega:SnapshotEntrega;snapshotEncerramento:SnapshotEncerramento|null;devolvidoEm:string|null;condicaoDevolucao:Condicao|null;motivoEncerramento:string|null;vencido?:boolean};
export type Manutencao={id:string;equipamentoId:string;equipamento:Equipamento;tipo:'PREVENTIVA'|'CORRETIVA';status:StatusManutencao;descricao:string;prestador:string|null;previsao:string|null;custoInformado:string|null;resultado:string|null;condicaoFinal:Condicao|null;revisao:number;criadoEm:string;encerradoEm:string|null;atrasada?:boolean};
export type Evento={id:string;tipo:string;atorId:string;dados:unknown;criadoEm:string;contratoId:string|null;manutencaoId:string|null};
export type DetalheBem={equipamento:Equipamento;contrato:Contrato|null;manutencao:Manutencao|null;historico:Pagina<Evento>};
export type Painel=Pagina<Equipamento>&{indicadores:Record<StatusBem,number>&{vencidos:number}};
export type Cessao={revisao:number;clienteId:string;inicio:string;vencimento:string|null;enderecoInstalacao:string;recebedor:string;observacao:string|null};
const root='/comodatos',enc=encodeURIComponent;
export const comodatosApi={
 equipamentos:(pagina:number,q:string,status?:string)=>api.get<Painel>(root+'/equipamentos',{params:{pagina,q,status}}).then(r=>r.data),
 equipamento:(id:string,pagina=1)=>api.get<DetalheBem>(root+'/equipamentos/'+enc(id),{params:{pagina}}).then(r=>r.data),
 clientes:(pagina:number,q:string)=>api.get<Pagina<ClienteComodato>>(root+'/clientes',{params:{pagina,q}}).then(r=>r.data),
 criar:(d:Ficha)=>api.post<Equipamento>(root+'/equipamentos',d).then(r=>r.data),
 editar:(id:string,d:Omit<Ficha,'condicao'>&{revisao:number})=>api.patch<Equipamento>(root+'/equipamentos/'+enc(id),d).then(r=>r.data),
 situacao:(id:string,d:{revisao:number;status:'DISPONIVEL'|'INATIVO';motivo:string})=>api.post<Equipamento>(root+'/equipamentos/'+enc(id)+'/situacao',d).then(r=>r.data),
 ceder:(id:string,d:Cessao)=>api.post<Contrato>(root+'/equipamentos/'+enc(id)+'/ceder',d).then(r=>r.data),
 contratos:(pagina:number,q:string,status?:string)=>api.get<Pagina<Contrato>>(root+'/contratos',{params:{pagina,q,status}}).then(r=>r.data),
 contrato:(id:string)=>api.get<Contrato>(root+'/contratos/'+enc(id)).then(r=>r.data),
 renovar:(id:string,d:{revisao:number;vencimento:string;motivo:string})=>api.post<Contrato>(root+'/contratos/'+enc(id)+'/renovar',d).then(r=>r.data),
 encerrar:(id:string,d:{revisao:number;motivo:string}&({tipo:'DEVOLVIDO';condicao:Condicao}|{tipo:'PERDIDO'}))=>api.post<Contrato>(root+'/contratos/'+enc(id)+'/encerrar',d).then(r=>r.data),
 abrirManutencao:(id:string,d:{revisao:number;tipo:'PREVENTIVA'|'CORRETIVA';descricao:string;prestador:string|null;previsao:string|null})=>api.post<Manutencao>(root+'/equipamentos/'+enc(id)+'/manutencoes',d).then(r=>r.data),
 manutencoes:(pagina:number,q:string,status?:string)=>api.get<Pagina<Manutencao>>(root+'/manutencoes',{params:{pagina,q,status}}).then(r=>r.data),
 manutencao:(id:string)=>api.get<Manutencao>(root+'/manutencoes/'+enc(id)).then(r=>r.data),
 encerrarManutencao:(id:string,d:{revisao:number;resultado:string}&({tipo:'CONCLUIDA';condicao:Condicao;custoInformado:string|null}|{tipo:'CANCELADA'}))=>api.post<Manutencao>(root+'/manutencoes/'+enc(id)+'/encerrar',d).then(r=>r.data)
};
