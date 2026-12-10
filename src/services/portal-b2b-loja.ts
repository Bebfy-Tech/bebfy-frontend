import axios from 'axios';
import type {Pagina} from './comercial';
import type {EstudioPortal,ConfigPortal,HorarioPortal,RegiaoPortal} from './portal-b2b-admin';
import {validSlug} from './tenantUrls';
export type CadastroCompradorLoja={nome:string;email:string;telefone?:string;tipoPessoaSolicitado:'FISICA'|'JURIDICA';nomeComercial?:string};
export type CondicoesEntregaLoja={agendamentoRetiradaAtivo?:boolean;horariosSolicitaveis?:string[];preparacaoRetiradaMinutos?:number|null;revisao:number;entregaAtiva:boolean;retiradaAtiva:boolean;enderecoRetirada:string|null;horariosEntrega:HorarioPortal[];horariosRetirada:HorarioPortal[];instrucoes:string;regiao:Pick<RegiaoPortal,'nome'|'freteCentavos'|'gratisAPartirCentavos'|'pedidoMinimoCentavos'>|null;cepConsultado:string|null;aviso:string};
export type SessaoLoja={token:string;expiraEm:string;comprador:{id:string;nome:string}};
export type Disponibilidade='DISPONIVEL'|'INDISPONIVEL'|'SOB_CONSULTA';
export type CategoriaLoja={id:string;nome:string};
export type FaixaLoja={minimoUnidades:number;precoUnitario:string;promocaoIndisponivel?:boolean;promocao?:{nome:string;descontoBps:number;fim:string;bruto:string;total:string;economia:string}};
export type ProdutoLoja={id:number;nome:string;marca:string|null;unidadeMedida:string;portalDescricao:string|null;portalDestaque:boolean;categoria:CategoriaLoja|null;temFoto:boolean;disponibilidade:Disponibilidade;embalagens:{id:string;nome:string;fatorConversao:number;disponibilidade:Disponibilidade}[];faixas:FaixaLoja[]};
export type ComboLoja={id:string;revisao:number;nome:string;descontoBps:number;fim:string;itens:{produtoId:number;unidades:number;produto:{nome:string}}[]};
export type CotacaoComboLoja={combo:{id:string;revisao:number;quantidade:number;nome:string;descontoBps:number;inicio:string;fim:string};itens:{produtoId:number;nome:string;unidades:number;bruto:string;total:string;economia:string}[];bruto:string;total:string;economia:string;somentePrevia:true;aviso:string};
export type CatalogoLoja=Pagina<ProdutoLoja>&{pedidoMinimo:string;aviso:string};
export type VisualLoja={marca:EstudioPortal['marca'];configuracao:ConfigPortal};
export type ContaLoja={revisao:number;id:string;nome:string;email:string;telefone:string|null;nomeComercial:string|null;perfil:{cliente:{nome:string};pedidoMinimo:string;prazoDias:number}};
export type SelecaoComboLoja={id:string;revisao:number;quantidade:number};
export type CupomAplicado={id:string;codigo:string;nome:string;revisao:number;descontoBps:number;inicio:string;fim:string;pedidoMinimoCentavos:number};
export type PromocaoAplicada={cupom?:CupomAplicado;combo?:CotacaoComboLoja['combo'];promocao?:{id:string;revisao:number;nome:string;descontoBps:number;inicio:string;fim:string};bruto?:string;descontoValor?:string};
export type CarrinhoLoja={selecaoCombo?:SelecaoComboLoja;comboPortal?:CotacaoComboLoja['combo']|null;revisao:number;total:string|null;subtotalCotado:string;pedidoMinimo:string;minimoAtingido:boolean;aviso:string;itens:({produtoId:number;embalagemId:string|null;quantidade:number;situacao:'COTADO'|'INDISPONIVEL';nome?:string;embalagemNome?:string;total?:string}&PromocaoAplicada)[]};
export type AcompanhamentoRetiradaLoja={horarioSolicitado?:string;vagaConfirmada?:boolean;situacao:'AGUARDANDO_CONFIRMACAO'|'EM_PREPARACAO'|'PRONTO_RETIRADA'|'RETIRADO'|'PRAZO_ENCERRADO'|'CANCELADO'|'INDISPONIVEL';local:string;prontoEm:string|null;retirarAte:string|null};
export type NotificacaoLoja={id:string;pedidoId:string;tipo:string;criadoEm:string;lidaEm:string|null;mensagem:string};
export type NotificacoesLoja=Pagina<NotificacaoLoja>&{naoLidas:number};
export type PedidoLoja={acompanhamentoRetirada?:AcompanhamentoRetiradaLoja|null;revisao:number;id:string;status:string;faseOperacional:string;total:string;criadoEm:string;podeCancelar:boolean};
export type ModalidadeLoja='ENTREGA'|'RETIRADA';
export type SnapshotEntregaLoja={horarioRetiradaSolicitado?:string;preparacaoRetiradaMinutos?:number;modalidade:ModalidadeLoja;revisao:number;regiaoId:string|null;regiaoNome:string|null;cep:string|null;endereco:string;subtotalProdutos:string;frete:string;total:string};
export type DetalheLoja=PedidoLoja&{terceiroRetiradaAutorizado?:string|null;podeAutorizarTerceiro?:boolean;codigoRetirada?:string|null;retiradaConfirmada:boolean;entregaPortal?:SnapshotEntregaLoja;enderecoEntrega:string|null;pagamento:string;observacao:string|null;itens:({produtoId:number;nome:string;embalagemNome:string;quantidade:number;total:string}&PromocaoAplicada)[]};
export type FinanceiroLoja={credito:{autorizado:boolean;modalidade:string;limite:string|null;disponivel:string|null;prazoDias:number};pendencias:{titulos:string;vencidos:string;fiado:string;comprometido:string};aviso:string};
export type TituloLoja={id:string;valor:string;valorBaixado:string;saldo:string;status:string;dataVencimento:string;dataRecebimento:string|null;vencido:boolean};
export type PagamentoLoja={id:string;tituloId:string;principal:string;juros:string;multa:string;desconto:string;valorLiquido:string;forma:string;criadoEm:string;estornoDeId:string|null;situacao:'REGISTRADO'|'ESTORNADO'|'ESTORNO';comprovanteDisponivel:boolean};
export type ComprovanteLoja={tipo:'COMPROVANTE_REGISTRO_RECEBIMENTO';referencia:string;emitidoEm:string;distribuidora:string;cliente:string|null;pagamento:PagamentoLoja;titulo:TituloLoja;aviso:string};
export type RetornaveisLoja={total:number;naoClassificados:number;itens:{tipoVasilhameId:number;nome:string;quantidade:number}[];referenciaEm:string};
export type FinanceiroPedidoLoja={pedidoId:string;statusPedido:string;totalPedido:string;titulo:TituloLoja|null};
export type LinhaCarrinho={produtoId:number;embalagemId:string|null;quantidade:number};
export type FinalizacaoLoja={cupom?:string;horarioRetiradaSolicitado?:string;revisao:number;enderecoId:string|null;modalidade:ModalidadeLoja;pagamento:'AVISTA'|'PRAZO';observacao:string|null};
export type RevisaoLoja={cupomPortal?:CupomAplicado;revisao:number;confirmacao:string;itens:CarrinhoLoja['itens'];total:string;endereco:EnderecoLoja|null;entregaPortal:SnapshotEntregaLoja|null;pagamento:'AVISTA'|'PRAZO';observacao:string|null;aviso:string};
export type EnvioLoja={id:string;status:string;total:string;repetido:boolean};
export type EnderecoLoja={id:string;nome:string;endereco:string;cep:string|null};
export type EnderecosLoja={revisao:number;itens:EnderecoLoja[]};
export type DadosEnderecoLoja={revisao:number;nome:string;cep:string;logradouro:string;numero:string;complemento:string;bairro:string;cidade:string;uf:string};
export type RecompraLoja=Omit<CarrinhoLoja,'revisao'>&{revisaoCarrinho:number;carrinhoPossuiItens:boolean};
// Independent client. No ERP/SaaS interceptors, persistent token, or cookies.
const http=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:3000',timeout:20000,withCredentials:false});
const base='/atacado/portal-b2b/loja';
export function portalLoja(slug:string,token?:string){
 if(!validSlug(slug))throw new Error('Endereço de loja inválido.');
 const headers={'x-tenant':slug,...(token?{Authorization:'Bearer '+token}:{})};
 const get=<T>(p:string,signal?:AbortSignal,params?:object)=>http.get<T>(base+p,{headers,signal,params}).then(r=>r.data);
 return {
  login:(email:string,senha:string,signal?:AbortSignal)=>http.post<SessaoLoja>(base+'/login',{email,senha},{headers,signal}).then(r=>r.data),
  cadastrar:(d:CadastroCompradorLoja)=>http.post<{mensagem:string}>(base+'/cadastro',d,{headers}).then(r=>r.data),
  reenviarConfirmacao:(email:string)=>http.post<{mensagem:string}>(base+'/confirmacao/reenviar',{email},{headers}).then(r=>r.data),
  solicitarRecuperacao:(email:string)=>http.post<{mensagem:string}>(base+'/recuperacao/solicitar',{email},{headers}).then(r=>r.data),
  confirmarEmail:(token:string,senha:string)=>http.post<{confirmado:boolean}>(base+'/confirmacao',{token,senha},{headers}).then(r=>r.data),
  redefinirSenha:(token:string,senha:string)=>http.post<{redefinida:boolean}>(base+'/recuperacao/confirmar',{token,senha},{headers}).then(r=>r.data),
  logout:()=>http.post(base+'/logout',{}, {headers}).then(r=>r.data),
  visual:(signal?:AbortSignal)=>get<VisualLoja>('/visual',signal),
  entrega:(cep:string,signal?:AbortSignal)=>get<CondicoesEntregaLoja>('/entrega',signal,cep?{cep}:undefined),
  catalogo:(pagina:number,q:string,categoriaId:string,signal?:AbortSignal,somenteOfertas=false)=>get<CatalogoLoja>('/catalogo',signal,{pagina,limite:12,q,categoriaId,somenteOfertas}),
  combos:(pagina:number,signal?:AbortSignal)=>get<Pagina<ComboLoja>&{somentePrevia:true}>('/combos',signal,{pagina}),
  cotarCombo:(id:string,revisao:number,quantidade:number)=>http.post<CotacaoComboLoja>(base+'/combos/cotar',{id,revisao,quantidade},{headers}).then(r=>r.data),
  categorias:(pagina:number,signal?:AbortSignal)=>get<Pagina<CategoriaLoja>>('/categorias',signal,{pagina,limite:30}),
  foto:(id:number,signal?:AbortSignal)=>http.get<Blob>(base+'/catalogo/'+id+'/foto',{headers,signal,responseType:'blob'}).then(r=>r.data),
  carrinho:(signal?:AbortSignal)=>get<CarrinhoLoja>('/carrinho',signal),
  salvarCarrinho:(revisao:number,itens:LinhaCarrinho[])=>http.patch<CarrinhoLoja>(base+'/carrinho',{revisao,itens},{headers}).then(r=>r.data),
  selecionarCombo:(revisaoCarrinho:number,selecao:SelecaoComboLoja)=>http.patch<CarrinhoLoja>(base+'/carrinho/combo',{revisaoCarrinho,selecao},{headers}).then(r=>r.data),
  revisar:(d:FinalizacaoLoja)=>http.post<RevisaoLoja>(base+'/carrinho/revisar',d,{headers}).then(r=>r.data),
  enviar:(d:FinalizacaoLoja,chave:string,confirmacao:string)=>http.post<EnvioLoja>(base+'/carrinho/enviar',{...d,chave,confirmacao},{headers}).then(r=>r.data),
  notificacoes:(pagina:number,signal?:AbortSignal,limite=20)=>get<NotificacoesLoja>('/notificacoes',signal,{pagina,limite}),
  lerNotificacao:(id:string)=>http.patch<{id:string;lidaEm:string}>(base+'/notificacoes/'+encodeURIComponent(id)+'/lida',{}, {headers}).then(r=>r.data),
  pedidos:(pagina:number,signal?:AbortSignal)=>get<Pagina<PedidoLoja>>('/pedidos',signal,{pagina,limite:20}),
  pedido:(id:string,signal?:AbortSignal)=>get<DetalheLoja>('/pedidos/'+encodeURIComponent(id),signal),
  autorizarTerceiro:(id:string,revisao:number,nome:string|null)=>http.patch<{id:string;revisao:number;terceiroRetiradaAutorizado:string|null}>(base+'/pedidos/'+encodeURIComponent(id)+'/terceiro-retirada',{revisao,nome},{headers}).then(r=>r.data),
  cancelarPedido:(id:string,revisao:number,motivo:string)=>http.patch<{id:string;status:string;revisao:number}>(base+'/pedidos/'+encodeURIComponent(id)+'/cancelar',{revisao,motivo},{headers}).then(r=>r.data),
  recompra:(id:string,signal?:AbortSignal)=>get<RecompraLoja>('/pedidos/'+encodeURIComponent(id)+'/recompra',signal),
  conta:(signal?:AbortSignal)=>get<ContaLoja>('/conta',signal),
  editarConta:(d:{revisao:number;nome:string;telefone:string|null})=>http.patch(base+'/conta',d,{headers}).then(r=>r.data),
  salvarEndereco:(d:DadosEnderecoLoja,id?:string)=> (id?http.patch(base+'/enderecos/'+encodeURIComponent(id),d,{headers}):http.post(base+'/enderecos',d,{headers})).then(r=>r.data),
  inativarEndereco:(id:string,revisao:number)=>http.patch(base+'/enderecos/'+encodeURIComponent(id)+'/inativar',{revisao},{headers}).then(r=>r.data),
  enderecos:(signal?:AbortSignal)=>get<EnderecosLoja>('/enderecos',signal),
  financeiro:(signal?:AbortSignal)=>get<FinanceiroLoja>('/financeiro',signal),
  titulos:(pagina:number,signal?:AbortSignal)=>get<Pagina<TituloLoja>>('/financeiro/titulos',signal,{pagina,limite:20}),
  pagamentos:(pagina:number,signal?:AbortSignal,pedidoId?:string)=>get<Pagina<PagamentoLoja>>(pedidoId?'/pedidos/'+encodeURIComponent(pedidoId)+'/pagamentos':'/financeiro/pagamentos',signal,{pagina,limite:20}),
  comprovante:(id:string,signal?:AbortSignal,pedidoId?:string)=>get<ComprovanteLoja>((pedidoId?'/pedidos/'+encodeURIComponent(pedidoId):'/financeiro')+'/comprovantes/'+encodeURIComponent(id),signal),
  retornaveis:(signal?:AbortSignal)=>get<RetornaveisLoja>('/financeiro/retornaveis',signal),
  financeiroPedido:(id:string,signal?:AbortSignal)=>get<FinanceiroPedidoLoja>('/pedidos/'+encodeURIComponent(id)+'/financeiro',signal)
 };
}
