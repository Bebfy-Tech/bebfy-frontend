import {expect,test} from '@playwright/test';

// UI contract fixtures only: real API authorization, reservation and accounting
// are covered separately in the backend integration suite. No production gate
// is opened, and no real buyer credentials or database writes are used here.
test('portal comprador: agendamento, avisos, código e terceiro no desktop e celular',async({page},testInfo)=>{
 const slug='portal-qa-visual',base='/atacado/portal-b2b/loja',token='A'.repeat(43);
 const id='10000000-0000-4000-8000-000000000001',nid='20000000-0000-4000-8000-000000000001';
 const dia=new Date(Date.now()+86400000).toISOString().slice(0,10),horario=dia+'T10:30';
 const now=new Date().toISOString(),futuro=new Date(Date.now()+86400000).toISOString();
 const marca={empresaId:1,nomeFantasia:'Distribuidora QA',slug,subdominio:slug,corPrincipal:'#32DCA0',corSecundaria:'#18212A',tema:'ESCURO',logoBase64:null,usarLogoImpressao:false,aparencia:null,ativos:{}};
 const snapshot={modalidade:'RETIRADA',revisao:1,regiaoId:null,regiaoNome:null,cep:null,endereco:'Rua QA, 1',subtotalProdutos:'10',frete:'0',total:'10',preparacaoRetiradaMinutos:30,horarioRetiradaSolicitado:horario};
 const promocao={id:'promo-qa',revisao:1,nome:'Oferta QA',descontoBps:2000,inicio:dia,fim:dia};
 const item={produtoId:1,embalagemId:null,nome:'Produto QA',embalagemNome:'Unidade',quantidade:2,situacao:'COTADO',total:'10',bruto:'12.5',descontoValor:'2.5',promocao};
 let enviado=false,lidaEm:string|null=null,nome:string|null=null,revisao=3,codigo='A1B2C3D4E5F6',retirarAte=futuro;
 const comboId='30000000-0000-4000-8000-000000000001';
 const combo={id:comboId,revisao:1,nome:'Combo QA',descontoBps:1000,inicio:dia,fim:dia,quantidade:2};
 const componentes=[{produtoId:1,unidades:2,produto:{nome:'Produto QA'}},{produtoId:2,unidades:1,produto:{nome:'Segundo QA'}}];
 const linhasCombo=[{produtoId:1,nome:'Produto QA',unidades:4,bruto:'20',total:'18',economia:'2'},{produtoId:2,nome:'Segundo QA',unidades:2,bruto:'20',total:'18',economia:'2'}];
 let comboAtivo=false,revCombo=2;
 const carrinhoCombo=()=>({revisao:revCombo,total:'36',subtotalCotado:'36',pedidoMinimo:'0',minimoAtingido:true,aviso:'Cotação QA',selecaoCombo:{id:comboId,revisao:1,quantidade:2},comboPortal:combo,itens:linhasCombo.map(i=>({...i,quantidade:i.unidades,embalagemId:null,embalagemNome:'Unidade',situacao:'COTADO',descontoValor:i.economia,combo}))});
 const chamadas:string[]=[];
 const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS','access-control-allow-headers':'authorization,content-type,x-tenant','cache-control':'private, no-store'};
 const pagina=(itens:unknown[],limite=20)=>({itens,total:itens.length,pagina:1,limite});
 const pedido=()=>({id,revisao,status:'RESERVADO',faseOperacional:'CONFERIDO',total:'10',criadoEm:now,podeCancelar:false,acompanhamentoRetirada:{situacao:'PRONTO_RETIRADA',local:snapshot.endereco,prontoEm:now,retirarAte,horarioSolicitado:horario,vagaConfirmada:true}});
 await page.route('**/identidade-visual',r=>r.fulfill({status:200,json:marca,headers}));
 await page.route('**/atacado/portal-b2b/loja/**',async r=>{
  const req=r.request(),url=new URL(req.url()),path=url.pathname.slice(base.length),method=req.method();
  const reply=(json:unknown,status=200)=>r.fulfill({status,json,headers});
  if(method==='OPTIONS'){await r.fulfill({status:204,headers});return}
  chamadas.push(method+' '+path);
  expect(req.headers()['x-tenant']).toBe(slug);
  if(path==='/login'){
   expect(req.postDataJSON()).toEqual({email:'comprador@example.invalid',senha:'senha-teste-visual-2026'});
   await reply({token,expiraEm:futuro,comprador:{id:'qa-comprador',nome:'Comprador QA'}});return;
  }
  expect(req.headers().authorization).toBe('Bearer '+token);
  if(path==='/visual'){await reply({marca,configuracao:{tema:'HERDAR',titulo:'Loja de homologação',subtitulo:'Compras de teste',corPrincipal:null,banners:[],exibirRecompra:true}});return}
  if(path==='/entrega'){await reply({revisao:1,entregaAtiva:false,retiradaAtiva:true,enderecoRetirada:snapshot.endereco,horariosEntrega:[],horariosRetirada:[],instrucoes:'',regiao:null,cepConsultado:null,aviso:'Condições de teste',agendamentoRetiradaAtivo:true,horariosSolicitaveis:[horario],preparacaoRetiradaMinutos:30});return}
  if(path==='/categorias'){await reply(pagina([]));return}
  if(path==='/catalogo'){const produto={id:1,nome:'Produto QA',marca:null,unidadeMedida:'UN',portalDescricao:null,portalDestaque:false,categoria:null,temFoto:false,disponibilidade:'DISPONIVEL',embalagens:[]};const produtos=[{...produto,faixas:[{minimoUnidades:2,precoUnitario:'6.25',promocao:{nome:'Oferta QA',descontoBps:2000,fim:dia,bruto:'12.5',total:'10',economia:'2.5'}}]},{...produto,id:2,nome:'Oferta bloqueada QA',faixas:[{minimoUnidades:1,precoUnitario:'8',promocaoIndisponivel:true}]}];await reply({...pagina(url.searchParams.get('somenteOfertas')==='true'?produtos.slice(0,1):produtos,12),pedidoMinimo:'0',aviso:'Cotação QA'});return}
  if(path==='/enderecos'){await reply({revisao:0,itens:[]});return}
  if(path==='/combos'){await reply({...pagina([{...combo,itens:componentes}],8),somentePrevia:true});return}
  if(path==='/combos/cotar'){expect(req.postDataJSON()).toEqual({id:comboId,revisao:1,quantidade:2});await reply({combo,itens:linhasCombo,bruto:'40',total:'36',economia:'4',somentePrevia:true,aviso:'Cotação QA'});return}
  if(path==='/carrinho/combo'){expect(method).toBe('PATCH');expect(req.postDataJSON()).toEqual({revisaoCarrinho:revCombo,selecao:{id:comboId,revisao:1,quantidade:2}});comboAtivo=true;revCombo++;await reply(carrinhoCombo());return}
  if(path==='/carrinho'){
   if(method==='PATCH'){expect(req.postDataJSON()).toEqual({revisao:revCombo,itens:[]});comboAtivo=false;revCombo++}
   await reply(comboAtivo?carrinhoCombo():{revisao:enviado?revCombo:1,total:enviado?'0':'10',subtotalCotado:enviado?'0':'10',pedidoMinimo:'0',minimoAtingido:!enviado,aviso:'Cotação QA',itens:enviado?[]:[item]});return
  }
  if(path==='/carrinho/revisar'||path==='/carrinho/enviar'){
   const body=req.postDataJSON();expect(body).toMatchObject({revisao:1,modalidade:'RETIRADA',enderecoId:null,horarioRetiradaSolicitado:horario,pagamento:'AVISTA'});
   if(path.endsWith('/revisar'))await reply({revisao:1,confirmacao:'confirmacao-qa',itens:[item],total:'10',endereco:null,entregaPortal:snapshot,pagamento:'AVISTA',observacao:null,aviso:'Revise as condições'});
   else{expect(body.confirmacao).toBe('confirmacao-qa');expect(body.chave).toMatch(/^[a-f0-9-]{36}$/);enviado=true;await reply({id,status:'RASCUNHO',total:'10',repetido:false})}
   return;
  }
  if(path==='/notificacoes'){await reply({...pagina(enviado?[{id:nid,pedidoId:id,tipo:'PRONTO_RETIRADA',criadoEm:now,lidaEm,mensagem:'Consulte a situação atual e o código.'}]:[],Number(url.searchParams.get('limite')||20)),naoLidas:enviado&&!lidaEm?1:0});return}
  if(path==='/notificacoes/'+nid+'/lida'){expect(method).toBe('PATCH');lidaEm=now;await reply({id:nid,lidaEm});return}
  if(path==='/pedidos'){await reply(pagina(enviado?[pedido()]:[]));return}
  if(path==='/pedidos/'+id){await reply({...pedido(),codigoRetirada:codigo,terceiroRetiradaAutorizado:nome,podeAutorizarTerceiro:true,retiradaConfirmada:false,entregaPortal:snapshot,enderecoEntrega:null,pagamento:'AVISTA',observacao:null,itens:[item]});return}
  if(path==='/pedidos/'+id+'/terceiro-retirada'){
   expect(method).toBe('PATCH');const body=req.postDataJSON();expect(body.revisao).toBe(revisao);nome=body.nome;revisao++;codigo=nome?'B1C2D3E4F5A6':'C1D2E3F4A5B6';await reply({id,revisao,terceiroRetiradaAutorizado:nome});return;
  }
  if(path==='/logout'){await reply({encerrada:true});return}
  await reply({message:'Rota não prevista na fixture: '+path},404);
 });
 await page.goto('/'+slug+'/loja');
 await page.getByLabel('E-mail',{exact:true}).fill('comprador@example.invalid');
 await page.getByLabel('Senha',{exact:true}).fill('senha-teste-visual-2026');
 await page.getByRole('button',{name:'Entrar na loja'}).click();
 await expect(page.getByRole('heading',{name:'Loja de homologação'})).toBeVisible();
 const nav=page.getByRole('navigation',{name:'Navegação da loja'});
 await expect(nav.getByRole('button')).toHaveCount(5);
 await nav.getByRole('button',{name:'Catálogo',exact:true}).click();
 const oferta=page.locator('.pl-product').filter({has:page.getByRole('heading',{name:'Produto QA',exact:true})});
 await expect(oferta.getByText('20% OFF',{exact:true})).toBeVisible();
 await expect(oferta.locator('.pl-offer-price del')).toHaveText(/12,50/);
 await expect(oferta.locator('.pl-offer-price strong')).toHaveText(/10,00/);
 const bloqueada=page.locator('.pl-product').filter({has:page.getByRole('heading',{name:'Oferta bloqueada QA',exact:true})});
 await expect(bloqueada.getByText('Oferta indisponível. Consulte a loja.')).toBeVisible();
 await expect(bloqueada.locator('.pl-offer-tag')).toHaveCount(0);
 await page.getByRole('button',{name:'Ofertas especiais',exact:true}).click();
 await expect(page.getByRole('button',{name:'Ofertas especiais',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(bloqueada).toHaveCount(0);
 await expect(oferta).toBeVisible();
 await page.getByRole('button',{name:'Todos os produtos',exact:true}).click();
 await expect(bloqueada).toBeVisible();
 await testInfo.attach('portal-ofertas-'+testInfo.project.name,{body:await page.screenshot(),contentType:'image/png'});
 await nav.getByRole('button',{name:'Carrinho',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Meu carrinho',exact:true})).toBeVisible();
 await expect(page.locator('.pl-promo-aplicada')).toContainText('Oferta QA');
 await expect(page.locator('.pl-promo-aplicada')).toContainText(/2,50/);
 await expect(page.getByLabel('Modalidade',{exact:true})).toBeVisible();
 await page.getByLabel('Modalidade',{exact:true}).selectOption('RETIRADA');
 await page.getByLabel('Dia',{exact:true}).selectOption(dia);
 await expect(page.getByRole('button',{name:'Revisar pedido',exact:true})).toBeDisabled();
 await page.getByLabel('Horário de preferência (Brasília)').selectOption('10:30');
 await page.getByRole('button',{name:'Revisar pedido',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Revisar pedido',exact:true})).toBeVisible();
 await expect(page.locator('.pl-promo-aplicada')).toContainText('Oferta QA');
 await expect(page.getByText('Sem cobrança',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Confirmar e enviar pedido'}).click();
 await expect(page.getByRole('heading',{name:'Pedido enviado'})).toBeVisible();
 await page.getByRole('button',{name:'Meus pedidos',exact:true}).click();
 await expect(page.getByText('Pronto para retirada',{exact:true})).toBeVisible();
 await expect(page.locator('.pl-retirada-code')).toHaveCount(0);
 const sino=page.getByRole('button',{name:/^Notificações/});
 await expect(sino).toHaveAccessibleName('Notificações (1 não lidas)');
 await sino.click();
 await expect(page.getByRole('heading',{name:'Notificações',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Consultar pedido'}).click();
 await expect(page.locator('.pl-retirada-code strong')).toHaveText('A1B2 C3D4 E5F6');
 await expect(page.locator('.pl-promo-aplicada')).toContainText('Oferta QA');
 await expect(sino).toHaveAccessibleName('Notificações (0 não lidas)');
 await page.getByLabel('Nome completo da pessoa autorizada').fill('Pessoa QA');
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Salvar autorização'}).click();
 await expect(page.getByText('Autorizado: Pessoa QA',{exact:true})).toBeVisible();
 await expect(page.locator('.pl-retirada-code strong')).toHaveText('B1C2 D3E4 F5A6');
 await expect(page.getByText('A1B2 C3D4 E5F6',{exact:true})).toHaveCount(0);
 await testInfo.attach('portal-retirada-'+testInfo.project.name,{body:await page.screenshot(),contentType:'image/png'});
 const navBounds=await nav.boundingBox(),viewport=page.viewportSize();
 expect(navBounds).not.toBeNull();expect(viewport).not.toBeNull();
 expect(Math.abs(navBounds!.y+navBounds!.height-viewport!.height)).toBeLessThanOrEqual(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Revogar autorização'}).click();
 await expect(page.getByText('Nenhum terceiro indicado.',{exact:true})).toBeVisible();
 await expect(page.locator('.pl-retirada-code strong')).toHaveText('C1D2 E3F4 A5B6');
 retirarAte=new Date(Date.now()-1000).toISOString();
 await page.getByRole('button',{name:'Atualizar pedido',exact:true}).click();
 await expect(page.getByText('Prazo de retirada encerrado',{exact:true})).toBeVisible();
 await expect(page.locator('.pl-retirada-code')).toHaveCount(0);
 await nav.getByRole('button',{name:'Catálogo',exact:true}).click();
 await page.getByRole('button',{name:'Combos',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Combo QA',exact:true})).toBeVisible();
 await page.getByLabel('Quantidade de combos').fill('2');
 await page.getByRole('button',{name:'Calcular valor do combo'}).click();
 await expect(page.getByRole('region',{name:'Cotação do combo'}).locator('strong')).toHaveText(/36,00/);
 await page.getByRole('button',{name:'Adicionar combo ao carrinho'}).click();
 await expect(page.getByText('Combo adicionado. Consulte o carrinho para revisar o pedido.',{exact:true})).toBeVisible();
 await nav.getByRole('button',{name:'Carrinho',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Combo QA',exact:true})).toBeVisible();
 await expect(page.locator('.pl-promo-aplicada')).toHaveCount(2);
 await expect(page.getByRole('button',{name:/^Aumentar /})).toHaveCount(0);
 await expect(page.getByRole('button',{name:/^Diminuir /})).toHaveCount(0);
 await testInfo.attach('portal-combo-'+testInfo.project.name,{body:await page.screenshot(),contentType:'image/png'});
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Remover combo completo'}).click();
 await expect(page.getByText('Seu carrinho está vazio.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Sair',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Acesso do comprador'})).toBeVisible();
 expect(await page.evaluate(()=>Object.values(localStorage).some(v=>v.includes('A'.repeat(43))))).toBe(false);
 expect(chamadas).toContain('POST /logout');
});
