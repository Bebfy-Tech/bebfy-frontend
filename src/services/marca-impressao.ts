import {imagemMarcaSrc,logoSrc} from './identidade-visual';
import type {IdentidadePublica} from './identidade-visual';
export type MarcaDocumento={nome:string;logo:string|null;alinhamento:'CENTRAL'|'ESQUERDA';rodape:string};
let atual:{slug:string;marca:MarcaDocumento}|null=null;
// Only the mounted tenant provider may register the currently published identity.
export function registrarMarcaImpressao(slug:string,data:IdentidadePublica|null){
 const registro=data?{slug,marca:{
  nome:data.aparencia?.nomeExibicao||data.nomeFantasia,
  // A dedicated print asset is an explicit opt-in. Keep legacy receipt settings otherwise.
  logo:imagemMarcaSrc(data.ativos?.IMPRESSAO)??(data.usarLogoImpressao?(imagemMarcaSrc(data.ativos?.CLARO)??imagemMarcaSrc(data.ativos?.PRINCIPAL)??logoSrc(data.logoBase64)):null),
  alinhamento:data.aparencia?.cabecalhoDocumento??'CENTRAL',
  rodape:data.aparencia?.rodapeDocumento??''
 }}:null;
 atual=registro;return ()=>{if(atual===registro)atual=null;};
}
export function marcaImpressaoAtual(slug:string){return slug&&atual?.slug===slug?atual.marca:null;}
export function aplicarMarcaDocumento(root:HTMLElement,marca:MarcaDocumento|null,rodape:boolean,largura:number){
 if(!marca)return;
 const doc=root.ownerDocument;
 const header=root.querySelector('header');
 if(header)header.style.textAlign=marca.alinhamento==='ESQUERDA'?'left':'center';
 if(marca.logo){
  // Do not touch product photos, signatures or other images; only replace the known receipt-logo slot.
  root.querySelectorAll('[data-print-logo-legacy],[data-print-brand-logo]').forEach(x=>x.remove());
  const img=doc.createElement('img');img.src=marca.logo;img.alt='Logotipo de '+marca.nome;img.setAttribute('data-print-brand-logo','true');
  Object.assign(img.style,{display:'block',width:Math.min(largura,largura<100?32:55)+'mm',maxWidth:'100%',maxHeight:'25mm',objectFit:'contain',margin:marca.alinhamento==='ESQUERDA'?'0 auto 3mm 0':'0 auto 3mm'});
  (header??root).prepend(img);
 }
 root.querySelectorAll('[data-print-brand-footer]').forEach(x=>x.remove());
 if(rodape&&marca.rodape){
  const p=doc.createElement('p');p.setAttribute('data-print-brand-footer','true');p.textContent=marca.rodape;p.style.textAlign=marca.alinhamento==='ESQUERDA'?'left':'center';p.style.marginTop='4mm';p.style.whiteSpace='pre-wrap';root.appendChild(p);
 }
 // Legal company names, document disclaimers, totals and original contents are preserved.
}
