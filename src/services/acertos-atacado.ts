import {api} from './api';
import type {Pagina} from './comercial';
export const formasAcerto={DINHEIRO:'Dinheiro',PIX:'Pix',CARTAO_DEBITO:'Cartão débito',CARTAO_CREDITO:'Cartão crédito',BOLETO:'Boleto',TRANSFERENCIA:'Transferência',OUTROS:'Outros',NAO_INFORMADO:'Não informado'} as const;
export type Forma=keyof typeof formasAcerto;
export type Origem='MOTORISTA'|'EMPRESA';
type Valor=string;
type Frota={motorista:string;placa:string;veiculo:string};
export type Recebimento={id:string;pedidoId:string;forma:Forma;valor:Valor;criadoEm:string;operadorId:string|null;formaNome:string|null;contaFinanceiraNome:string|null};
export type Totais={pedidos:number;expedidas:number;retornadas:number;faltantes:number;original:Valor;liquido:Valor;recebido:Valor;emAberto:Valor;reembolsoPendente:Valor;reembolsoPago:Valor};
export type ParadaAcerto={id:string;pedidoId:string;clienteNome:string;statusEntrega:string;pagamento:string;retorno:{unidadesExpedidas:number;unidadesRetornadas:number;faltantes:number;valorDevolvido:Valor};financeiro:{original:Valor;liquido:Valor;recebido:Valor;emAberto:Valor;reembolsoPendente:Valor;reembolsoPago:Valor};bloqueios:string[]};
export type Previa={cargaId:string;descricao:string;snapshotFrota:Frota;deposito:{id:string;nome:string};iniciadoEm:string;concluidoEm:string;paradas:ParadaAcerto[];recebimentos:Recebimento[];totais:Totais;bloqueios:{pedidoId:string;mensagem:string}[];assinatura:string};
export type Classificacao={baixaId:string;origem:Origem};
export type Conferencia={forma:Forma;valor:number};
export type Snapshot=Previa&{classificacao:Classificacao[];conferencia:{formas:{forma:Forma;esperado:Valor;conferido:Valor;diferenca:Valor}[];esperado:Valor;conferido:Valor};observacao:string};
export type Acerto={id:string;empresaId:number;cargaId:string;status:'ABERTO'|'CONCLUIDO';revisao:number;criadoEm:string;criadoPor:string;concluidoEm:string|null;concluidoPor:string|null;snapshot:Snapshot|null};
export type CargaResumo={id:string;descricao:string;snapshotFrota:Frota;concluidoEm:string;deposito:{nome:string};acerto:Pick<Acerto,'id'|'status'|'concluidoEm'>|null;_count:{paradas:number}};
export type Status='PENDENTE'|'ABERTO'|'CONCLUIDO';
export type Detalhe={acerto:Acerto|null;previa:Previa|null};
const base='/atacado/acertos';
export const acertoApi={
 listar:(pagina:number,q:string,status?:Status)=>api.get<Pagina<CargaResumo>>(base,{params:{pagina,q,...(status?{status}:{})}}).then(r=>r.data),
 consultar:(cargaId:string)=>api.get<Detalhe>(base+'/cargas/'+encodeURIComponent(cargaId)).then(r=>r.data),
 abrir:(cargaId:string)=>api.post<Acerto>(base,{cargaId}).then(r=>r.data),
 concluir:(id:string,d:{revisao:number;assinatura:string;recebimentos:Classificacao[];conferencia:Conferencia[];observacao:string})=>api.post<Acerto>(base+'/'+encodeURIComponent(id)+'/concluir',d).then(r=>r.data)
};
