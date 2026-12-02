import {api} from './api';
import type {Pagina} from './comercial';
export type FuncionarioFrota={id:string;nome:string;codigo:number|null;cargo:string;ativo:boolean};
export type MotoristaDados={funcionarioId:string;categoriaCnh:string;validadeCnh:string;disponivel:boolean;ativo:boolean;observacao:string|null};
export type Motorista=MotoristaDados&{id:string;revisao:number;funcionario:FuncionarioFrota;motivoIndisponibilidade:string|null;diasCnh:number};
export type VeiculoDados={placa:string;descricao:string;tipo:string;capacidadeKg:number;capacidadeLitros:number|null;categoriaCnh:string;licenciamentoAte:string;situacao:string;motoristaId:string|null;observacao:string|null};
export type Veiculo=VeiculoDados&{id:string;revisao:number;motorista:Motorista|null;motivosIndisponibilidade:string[];diasLicenciamento:number};
export type HistoricoFrota={id:string;acao:string;usuarioId:string|null;criadoEm:string;detalhes:string|null};
const base='/atacado/frota';
const listar=<T>(tipo:string,pagina:number,q:string)=>api.get<Pagina<T>>(base+'/'+tipo,{params:{pagina,q}}).then(r=>r.data);
export const frotaApi={
 veiculos:(pagina=1,q='')=>listar<Veiculo>('veiculos',pagina,q),
 motoristas:(pagina=1,q='')=>listar<Motorista>('motoristas',pagina,q),
 referencias:(pagina=1,q='')=>listar<FuncionarioFrota>('referencias',pagina,q),
 salvarVeiculo:(d:VeiculoDados,atual?:Veiculo)=>atual?api.patch<Veiculo>(base+'/veiculos/'+encodeURIComponent(atual.id),{...d,revisao:atual.revisao}).then(r=>r.data):api.post<Veiculo>(base+'/veiculos',d).then(r=>r.data),
 salvarMotorista:(d:MotoristaDados,atual?:Motorista)=>atual?api.patch<Motorista>(base+'/motoristas/'+encodeURIComponent(atual.id),{...d,revisao:atual.revisao}).then(r=>r.data):api.post<Motorista>(base+'/motoristas',d).then(r=>r.data),
 historico:(tipo:'veiculos'|'motoristas',id:string,pagina=1)=>api.get<Pagina<HistoricoFrota>>(base+'/'+tipo+'/'+encodeURIComponent(id)+'/historico',{params:{pagina}}).then(r=>r.data)
};
