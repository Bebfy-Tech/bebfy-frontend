import {api} from './api';
export type Pagina<T>={total:number;pagina:number;limite:number;itens:T[]};
export type TabelaDados={nome:string;descricao:string|null;ativo:boolean;vigenciaInicio:string|null;vigenciaFim:string|null;margemMinima?:number|null;descontoMaximo?:number};
export type Tabela=Omit<TabelaDados,'margemMinima'|'descontoMaximo'>&{margemMinima?:string|null;descontoMaximo?:string}&{id:string;revisao:number;_count?:{faixas:number;clientes:number}};
export type Faixa={minimoUnidades:number;precoUnitario:number};
export type ProdutoRef={id:number;nome:string;unidadeMedida:string;embalagens:{id:string;nome:string;fatorConversao:number}[]};
export type FaixaLinha={id:string;produtoId:number;minimoUnidades:number;precoUnitario:string;produto:{id:number;nome:string;ativo:boolean;unidadeMedida:string}};
export type PessoaRef={id:string;nome:string;codigo?:number;codigoCliente?:number;cpfCnpj?:string;ativo:boolean};
export type VendedorDados={funcionarioId:string;ativo:boolean;comissaoPercentual:number;territorio:string|null};
export type Vendedor=Omit<VendedorDados,'comissaoPercentual'>&{id:string;revisao:number;comissaoPercentual:string;funcionario:PessoaRef};
export type PerfilDados={clienteId:string;tabelaId:string|null;vendedorId:string|null;ativo:boolean;segmento:string|null;contatoCompras:string|null;emailCompras:string|null;prazoDias:number;pedidoMinimo:number;enderecoEntrega:string|null;observacao:string|null};
export type Perfil=Omit<PerfilDados,'pedidoMinimo'>&{id:string;revisao:number;pedidoMinimo:string;cliente:PessoaRef&{modalidadeCredito:string;limiteCredito:string;saldoDevedor:string};tabela:{id:string;nome:string;ativo:boolean}|null;vendedor:Vendedor|null};
export type Simulacao={unidades:number;fator:number;quantidade:number;precoUnitario:string;precoEmbalagem:string;total:string;minimoUnidades:number;bruto?:string;descontoValor?:string;descontoPercentual?:string;margemPercentual?:string;custoTotal?:string};
export type CreditoB2B={aprovavel:boolean;motivos:string[];exposicao:string;disponivel:string|null;fiado:string;titulos:string;vencidos:string;comprometido:string;pretendido:string;limite:string;modalidade:string;creditoBloqueado:boolean;bloquearVencidos:boolean;motivoCredito:string|null;revisao:number;quantidadeTitulos:number;quantidadeVencidos:number};
export type EnderecoB2B={id:string;nome:string;endereco:string;ativo:boolean};
export type HistoricoB2B={id:string;status:string;total:string;valorPrazo:string;criadoEm:string;reservaAte:string|null};
export type DesempenhoVendedor={mes:string;meta:string|null;revisao:number|null;reservado:string;progresso:string|null;comissaoPrevista:string;expedicao:{quantidade:number;bruto:string;devolvido:string;liquido:string;comissaoBruta:string;estornoComissao:string;comissaoLiquida:string;progresso:string|null};criterioExpedicao:string;situacoes:{status:string;quantidade:number;total:string}[];criterio:string};
export type Auditoria={id:string;acao:string;usuarioId:string|null;criadoEm:string;detalhes:string|null};
const base='/atacado/comercial';
const get=<T>(path:string,params?:object)=>api.get<T>(base+path,{params}).then(r=>r.data);
const save=<T>(path:string,d:unknown,edit=false)=> (edit?api.patch<T>(base+path,d):api.post<T>(base+path,d)).then(r=>r.data);
export const comercial={
 tabelas:(pagina=1,q='')=>get<Pagina<Tabela>>('/tabelas',{pagina,q}),
 faixas:(id:string,pagina=1,q='')=>get<Pagina<FaixaLinha>>('/tabelas/'+id+'/faixas',{pagina,q}),
 salvarTabela:(d:TabelaDados,t?:Tabela)=>save<Tabela>('/tabelas'+(t?'/'+t.id:''),t?{...d,revisao:t.revisao}:d,!!t),
 salvarFaixas:(t:Tabela,produtoId:number,faixas:Faixa[])=>save<Tabela>('/tabelas/'+t.id+'/faixas',{revisao:t.revisao,produtoId,faixas},true),
 duplicar:(t:Tabela,nome:string)=>save<Tabela>('/tabelas/'+t.id+'/duplicar',{revisao:t.revisao,nome}),
 reajustar:(t:Tabela,produtoIds:number[],percentual:number,motivo:string)=>save<Tabela>('/tabelas/'+t.id+'/reajuste',{revisao:t.revisao,produtoIds,percentual,motivo},true),
 historico:(id:string,pagina=1)=>get<Pagina<Auditoria>>('/tabelas/'+id+'/historico',{pagina}),
 simular:(tabelaId:string,produtoId:number,embalagemId:string|null,quantidade:number,descontoPercentual=0)=>save<Simulacao>('/simular',{tabelaId,produtoId,embalagemId,quantidade,descontoPercentual}),
 credito:(id:string,valor=0)=>get<CreditoB2B>('/clientes/'+id+'/credito',{valor}),
 politicaCredito:(id:string,d:{revisao:number;creditoBloqueado:boolean;bloquearVencidos:boolean;motivo:string})=>save<Perfil>('/clientes/'+id+'/credito',d,true),
 enderecos:(id:string)=>get<{revisao:number;itens:EnderecoB2B[]}>('/clientes/'+id+'/enderecos'),
 salvarEndereco:(perfilId:string,d:Omit<EnderecoB2B,'id'>&{revisao:number},id?:string)=>save<EnderecoB2B>('/clientes/'+perfilId+'/enderecos'+(id?'/'+id:''),d,!!id),
 historicoCliente:(id:string,pagina=1)=>get<Pagina<HistoricoB2B>>('/clientes/'+id+'/historico',{pagina}),
 desempenho:(id:string,mes:string)=>get<DesempenhoVendedor>('/vendedores/'+id+'/desempenho',{mes}),
 salvarMeta:(id:string,d:{mes:string;valor:number;revisao:number|null})=>save<unknown>('/vendedores/'+id+'/meta',d,true),
 vendedores:(pagina=1,q='')=>get<Pagina<Vendedor>>('/vendedores',{pagina,q}),
 clientes:(pagina=1,q='')=>get<Pagina<Perfil>>('/clientes',{pagina,q}),
 salvarVendedor:(d:VendedorDados,v?:Vendedor)=>save<Vendedor>('/vendedores'+(v?'/'+v.id:''),v?{...d,revisao:v.revisao}:d,!!v),
 salvarPerfil:(d:PerfilDados,p?:Perfil)=>save<Perfil>('/clientes'+(p?'/'+p.id:''),p?{...d,revisao:p.revisao}:d,!!p),
 referencias:<T>(tipo:string,q='')=>get<T[]>('/referencias/'+tipo,{q})
};
