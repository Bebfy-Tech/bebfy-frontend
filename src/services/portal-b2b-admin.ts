import {api} from './api';
import type {Pagina} from './comercial';
import type {AtivosMarca,ImagemMarca} from './identidade-visual';
export type SituacaoComprador='PENDENTE'|'ATIVO'|'BLOQUEADO';
export type CompradorPortal={id:string;nome:string;email:string;telefone:string|null;nomeComercial:string|null;tipoPessoaSolicitado:'FISICA'|'JURIDICA'|null;perfilId:string|null;perfil?:{cliente:{id:string;nome:string}}|null;situacao:SituacaoComprador;emailConfirmadoEm:string|null;consultaFinanceira:boolean;revisao:number;criadoEm:string};
export type CompradoresPagina=Pagina<CompradorPortal>&{resumo:{pendentes:number;ativos:number;bloqueados:number}};
const base='/atacado/portal-b2b/admin';
const patch=(path:string,dados:unknown)=>api.patch<CompradorPortal>(base+path,dados).then(r=>r.data);
export const portalAdmin={
 compradores:(pagina:number,q:string,situacao:SituacaoComprador|'',signal?:AbortSignal)=>api.get<CompradoresPagina>(base+'/compradores',{params:{pagina,limite:20,q,...(situacao?{situacao}:{})},signal}).then(r=>r.data),
 aprovar:(c:CompradorPortal,perfilId:string)=>patch('/compradores/'+encodeURIComponent(c.id)+'/aprovar',{perfilId,revisao:c.revisao}),
 bloquear:(c:CompradorPortal)=>patch('/compradores/'+encodeURIComponent(c.id)+'/bloquear',{revisao:c.revisao}),
 financeiro:(c:CompradorPortal,permitir:boolean)=>patch('/compradores/'+encodeURIComponent(c.id)+'/financeiro',{revisao:c.revisao,permitir})
};

export type ProdutoVitrine={id:number;nome:string;marca:string|null;ncm:string|null;ativo:boolean;categoria:{id:string;nome:string}|null;foto:{produtoId:number}|null;portalPublicado:boolean;portalNcmRevisado:string|null;portalDescricao:string|null;portalDestaque:boolean;portalRevisao:number;publicacaoEfetiva:boolean};
export type ConfigVitrine={revisao:number;publicado:boolean;destaque:boolean;descricao:string|null;revisaoComercialConfirmada:boolean};
export const vitrineApi={
 listar:(pagina:number,q:string,signal?:AbortSignal)=>api.get<Pagina<ProdutoVitrine>>(base+'/vitrine',{params:{pagina,limite:20,q},signal}).then(r=>r.data),
 salvar:(id:number,d:ConfigVitrine)=>api.patch<Omit<ProdutoVitrine,'publicacaoEfetiva'>>(base+'/vitrine/'+id,d).then(r=>r.data)
};

export type BannerPortal={id:string;titulo:string;texto:string;ativo:boolean;corFundo:string|null;imagem?:ImagemMarca};
export type ConfigPortal={titulo:string;subtitulo:string;tema:'HERDAR'|'CLARO'|'ESCURO';corPrincipal:string|null;exibirDestaques:boolean;exibirCategorias:boolean;exibirRecompra:boolean;banners:BannerPortal[]};
export type EstudioPortal={marca:{nomeFantasia:string;slug:string;corPrincipal:string;corSecundaria:string;tema:string;logoBase64:string|null;ativos:AtivosMarca};revisao:number;revisaoPublicada:number;publicada:ConfigPortal;rascunho:ConfigPortal|null;publicadoEm:string|null};
export type VersaoPortal={revisao:number;publicadoEm:string;publicadoPor:string|null};
const estudioPatch=<T>(path:string,d:unknown)=>api.patch<T>(base+'/estudio/'+path,d).then(r=>r.data);
export const estudioPortalApi={
 consultar:(signal?:AbortSignal)=>api.get<EstudioPortal>(base+'/estudio',{signal}).then(r=>r.data),
 rascunho:(revisao:number,c:ConfigPortal)=>estudioPatch<{revisao:number;rascunho:ConfigPortal}>('rascunho',{revisao,configuracao:{...c,banners:c.banners.map(({imagem:_,...b})=>b)}}),
 publicar:(revisao:number)=>estudioPatch<{revisao:number;revisaoPublicada:number;publicada:ConfigPortal}>('publicar',{revisao}),
 descartar:(revisao:number)=>estudioPatch<{revisao:number;publicada:ConfigPortal}>('descartar',{revisao}),
 imagem:(revisao:number,bannerId:string,imagem:ImagemMarca|null)=>estudioPatch<{revisao:number;rascunho:ConfigPortal}>('imagem',{revisao,bannerId,imagem}),
 historico:(pagina:number,signal?:AbortSignal)=>api.get<Pagina<VersaoPortal>>(base+'/estudio/historico',{params:{pagina},signal}).then(r=>r.data),
 restaurar:(revisao:number,versao:number)=>estudioPatch<{revisao:number;rascunho:ConfigPortal}>('restaurar',{revisao,versao})
};

export type HorarioPortal={dia:number;inicio:string;fim:string};
export type RegiaoPortal={id:string;nome:string;cepInicio:string;cepFim:string;freteCentavos:number;gratisAPartirCentavos:number|null;pedidoMinimoCentavos:number};
export type ConfigEntregaPortal={conferenciaIndividualRetirada?:boolean;depositoRetiradaId?:string|null;capacidadeRetiradaPorHorario?:number;agendamentoRetiradaAtivo?:boolean;preparacaoRetiradaMinutos?:number|null;entregaAtiva:boolean;retiradaAtiva:boolean;enderecoRetirada:string;instrucoes:string;horariosEntrega:HorarioPortal[];horariosRetirada:HorarioPortal[];regioes:RegiaoPortal[]};
export type EntregaPortal={revisao:number;configuracao:ConfigEntregaPortal;atualizadoEm:string|null};
export const entregaPortalApi={
 consultar:(signal?:AbortSignal)=>api.get<EntregaPortal>(base+'/entrega',{signal}).then(r=>r.data),
 salvar:(revisao:number,configuracao:ConfigEntregaPortal)=>api.patch<EntregaPortal>(base+'/entrega',{revisao,configuracao}).then(r=>r.data)
};

export type DadosPromocao={nome:string;tabelaId:string;produtoId:number;inicio:string;fim:string;descontoBps:number;ativo:boolean;revisao:number};
export type PromocaoPortal=DadosPromocao&{id:string;produto:{nome:string};tabela:{nome:string}};
export const promocoesPortalApi={
 listar:(pagina:number,signal?:AbortSignal)=>api.get<Pagina<PromocaoPortal>>(base+'/promocoes',{params:{pagina},signal}).then(r=>r.data),
 salvar:(d:DadosPromocao,id?:string)=>api.patch(base+'/promocoes'+(id?'/'+encodeURIComponent(id):''),d).then(r=>r.data)
};

export type DadosCombo=Omit<DadosPromocao,'produtoId'>&{itens:{produtoId:number;unidades:number}[]};
export type ComboPortal=Omit<DadosCombo,'itens'>&{id:string;tabela:{nome:string};itens:{produtoId:number;unidades:number;produto:{nome:string}}[]};
export const combosPortalApi={
 listar:(pagina:number,signal?:AbortSignal)=>api.get<Pagina<ComboPortal>>(base+'/combos',{params:{pagina},signal}).then(r=>r.data),
 salvar:(d:DadosCombo,id?:string)=>api.patch(base+'/combos'+(id?'/'+encodeURIComponent(id):''),d).then(r=>r.data)
};

export type DadosCupom=Omit<DadosPromocao,'produtoId'>&{codigo:string;pedidoMinimoCentavos:number;limiteTotal:number;limitePorComprador:number};
export type CupomPortal=DadosCupom&{id:string;tabela:{nome:string};_count?:{usos:number}};
export const cuponsPortalApi={
 listar:(pagina:number,signal?:AbortSignal)=>api.get<Pagina<CupomPortal>>(base+'/cupons',{params:{pagina},signal}).then(r=>r.data),
 salvar:(d:DadosCupom,id?:string)=>api.patch(base+'/cupons'+(id?'/'+encodeURIComponent(id):''),d).then(r=>r.data)
};
