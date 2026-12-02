import {api} from './api';
import type {Pagina} from './comercial';
export type PedidoCarga={id:string;clienteNome:string;enderecoEntrega:string|null;total:string;expedidoEm:string|null;unidades:number};
export type ParadaDados={pedidoId:string;pesoGramas:number;volumeLitros:number|null};
export type CargaDados={depositoId:string;veiculoId:string;motoristaId:string;descricao:string;dataProgramada:string;observacao:string|null;paradas:ParadaDados[]};
export type SnapshotFrota={placa:string;veiculo:string;motorista:string;capacidadeKg:number;capacidadeLitros:number|null};
export type Parada=ParadaDados&{id:string;ordem:number;vinculada:boolean;snapshotPedido:{clienteNome:string;enderecoEntrega:string;pagamento:string;total:string;itens:{produtoId:number;unidades:number;snapshot:{produtoNome:string;embalagemNome:string}}[]}};
export type Carga=Omit<CargaDados,'paradas'>&{id:string;revisao:number;status:'PLANEJADA'|'EM_ROTA'|'CONCLUIDA'|'CANCELADA';pesoGramas:number;volumeLitros:number|null;snapshotFrota:SnapshotFrota;deposito:{id:string;nome:string};paradas:Parada[];iniciadoEm:string|null;motivoCancelamento:string|null};
const base='/atacado/cargas';
export const cargaApi={
 listar:(pagina=1,q='',status='')=>api.get<Pagina<Carga>>(base,{params:{pagina,q,...(status?{status}:{})}}).then(r=>r.data),
 pedidos:(depositoId:string,pagina=1)=>api.get<Pagina<PedidoCarga>>(base+'/pedidos-disponiveis',{params:{depositoId,pagina}}).then(r=>r.data),
 detalhe:(id:string)=>api.get<Carga>(base+'/'+encodeURIComponent(id)).then(r=>r.data),
 salvar:(d:CargaDados,c?:Carga)=>c?api.patch<Carga>(base+'/'+c.id,{...d,revisao:c.revisao}).then(r=>r.data):api.post<Carga>(base,d).then(r=>r.data),
 iniciar:(c:Carga)=>api.post<Carga>(base+'/'+c.id+'/iniciar',{revisao:c.revisao}).then(r=>r.data),
 cancelar:(c:Carga,motivo:string)=>api.post<Carga>(base+'/'+c.id+'/cancelar',{revisao:c.revisao,motivo}).then(r=>r.data)
};
