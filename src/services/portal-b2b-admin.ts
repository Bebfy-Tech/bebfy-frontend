import {api} from './api';
import type {Pagina} from './comercial';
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
