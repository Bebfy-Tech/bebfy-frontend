import { expect, test } from '@playwright/test';

const SLUG = 'bebfybdteste';
const SENHA_INICIAL = '12345';
const SENHA_ROTACIONADA = 'SenhaForte!Bebfy2026';
const API = process.env.E2E_API_URL || 'http://localhost:3000';

async function entrar(page: import('@playwright/test').Page, senha: string) {
  await page.goto('/'+SLUG);
  await page.getByLabel('Código do funcionário').fill('1');
  await page.locator('input[type="password"]').first().fill(senha);
  await page.getByRole('button', { name: 'Entrar no sistema' }).click();
}

test('fluxo integrado: primeira senha, CRUD, API, sessão única e gestão SaaS', async ({ browser, request }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium', 'A jornada de ativação ocorre uma única vez no banco temporário.');
  test.setTimeout(360_000);
  const contextA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const a = await contextA.newPage();
  a.setDefaultTimeout(15_000);

  await a.goto('/');
  await expect(a.locator('body')).toContainText(/Bebfy|bebfy/i);

  await a.goto('/acessar');
  await a.getByLabel('Identificador da distribuidora').fill(SLUG);
  await a.getByRole('button', { name: 'Continuar para o login' }).click();
  await expect(a).toHaveURL(new RegExp('/'+SLUG+'$'));
  await entrar(a, SENHA_INICIAL);
  await expect(a.getByText('Defina sua senha pessoal')).toBeVisible();
  await expect(a).toHaveURL(/primeiro-acesso/);
  const troca = a.locator('input[type="password"]');
  await troca.nth(0).fill('senha-errada');
  await troca.nth(1).fill(SENHA_ROTACIONADA);
  await troca.nth(2).fill(SENHA_ROTACIONADA);
  await a.getByRole('button', { name: 'Salvar senha e acessar' }).click();
  await expect(a.getByRole('alert')).toContainText(/inválid|incorret|senha/i);
  await expect(a).toHaveURL(/primeiro-acesso/);
  // Invalid current password must not kick the user back to the login page.
  await troca.nth(0).fill(SENHA_INICIAL);
  await a.getByRole('button', { name: 'Salvar senha e acessar' }).click();
  await expect(a).toHaveURL(new RegExp('/'+SLUG+'/dashboard'));
  await expect(a.getByRole('heading', { name: 'Visão geral' })).toBeVisible();

  const tokenAnterior = await a.evaluate(() => localStorage.getItem('@Bebfy:token'));
  expect(tokenAnterior).toBeTruthy();
  // Capture the onboarding state before performing any operational registrations.
  const initialChecklist = await request.get(API+'/experiencia/checklist', {
    headers:{'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior},
  });
  expect(initialChecklist.status()).toBe(200);
  const onboarding = await initialChecklist.json() as {percentual:number;itens:Array<{rota:string;concluido:boolean}>};
  expect(onboarding.itens.find(i=>i.rota==='produtos')?.concluido).toBe(false);
  expect(onboarding.itens.find(i=>i.rota==='pdv')?.concluido).toBe(false);
  expect(onboarding.percentual).toBeLessThan(100);


  // The browser uses the same x-tenant and bearer contract as the NestJS API.
  const perf = await request.get(API + '/auth/perfil', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer ' + tokenAnterior },
  });
  expect(perf.status()).toBe(200);
  const outroTenant = await request.get(API + '/auth/perfil', {
    headers: { 'x-tenant': 'loja-inexistente', Authorization: 'Bearer ' + tokenAnterior },
  });
  expect(outroTenant.status()).toBeGreaterThanOrEqual(400);

  await a.goto('/'+SLUG+'/categorias');
  await expect(a.getByRole('heading', { name: 'Categorias' })).toBeVisible();
  await a.getByRole('button', { name: 'Nova categoria' }).click();
  await a.locator('#cadastro-nome').fill('Cervejas QA Browser');
  await a.locator('#cadastro-descricao').fill('Categoria exclusiva de homologação automatizada');
  await a.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(a.locator('table').getByText('Cervejas QA Browser')).toBeVisible();

  await a.goto('/'+SLUG+'/produtos');
  await expect(a.getByRole('heading', { name: 'Produtos' })).toBeVisible();
  const breadcrumb=a.getByRole('navigation',{name:'Caminho da tela'});
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('Produtos');
  const navUX09=a.getByRole('navigation',{name:'Módulos disponíveis'});
  const grupoMercadorias=navUX09.getByRole('button',{name:'Grupo Mercadorias',exact:true});
  await expect(grupoMercadorias).toHaveAttribute('aria-expanded','true');
  await grupoMercadorias.click();
  await expect(grupoMercadorias).toHaveAttribute('aria-expanded','false');
  await expect(navUX09.getByRole('link',{name:'Produtos',exact:true})).not.toBeVisible();
  await a.getByLabel('Buscar tela no menu').fill('Produtos');
  await expect(grupoMercadorias).toHaveAttribute('aria-expanded','true');
  await expect(navUX09.getByRole('link',{name:'Produtos',exact:true})).toBeVisible();
  await a.getByRole('button',{name:'Limpar busca',exact:true}).click();
  await expect(grupoMercadorias).toHaveAttribute('aria-expanded','false');
  await grupoMercadorias.click();
  await expect(navUX09.getByRole('link',{name:'Produtos',exact:true})).toBeVisible();
  await expect(a.locator('.bf-shell-header')).toHaveCount(0);
  await expect(a.getByRole('button',{name:/^Notificações:/})).toHaveCount(0);
  await expect(a.getByRole('button',{name:'Meu perfil',exact:true})).toHaveCount(0);
  await a.locator('.bf-sidebar-footer .bf-profile-button').click();
  await a.getByRole('button',{name:'Meu perfil',exact:true}).click();
  await expect(a.getByRole('dialog').getByRole('button',{name:'Fechar perfil'})).toBeVisible();
  await a.getByRole('button',{name:'Fechar perfil'}).click();
  await breadcrumb.getByRole('link',{name:'Distribuidora',exact:true}).click();
  await expect(a).toHaveURL(new RegExp('/'+SLUG+'/dashboard'));
  await expect(a.getByRole('button',{name:/^Notificações:/})).toBeVisible();
  await a.goto('/'+SLUG+'/produtos');
  await expect(a.getByRole('heading',{name:'Produtos',exact:true})).toBeVisible();
  await a.getByRole('button', { name: 'Novo produto', exact: true }).click();
  await a.locator('#produto-nome').fill('Cerveja Teste Playwright 350ml');
  await a.getByLabel('Unidade de estoque').selectOption({label:'UN — Unidade'});
  await a.getByRole('button', {name:'Preços e embalagens',exact:true}).click();
  await a.locator('#produto-precoVendaVarejo').fill('12,50');
  await a.getByRole('button', {name:'Estoque e lotes',exact:true}).click();
  await a.locator('#produto-estoqueAtual').fill('30');
  await a.getByRole('button', {name:'Salvar produto'}).click();
  await expect(a.getByText('Produto salvo com sucesso.')).toBeVisible();
  await a.getByRole('button', {name:'Produtos / Ficha do produto'}).click();
  await expect(a.locator('table').getByText('Cerveja Teste Playwright 350ml')).toBeVisible();

  await a.goto('/'+SLUG+'/clientes');
  await expect(a.getByRole('heading', {name: 'Clientes',exact: true})).toBeVisible();
  await a.getByRole('button', { name: 'Novo cliente' }).click();
  const customerForm = a.getByRole('dialog');
  await customerForm.getByLabel(/Nome \/ razão social/).fill('Cliente QA Playwright');
  await customerForm.getByLabel('Modalidade de crédito').selectOption('LIMITADO');
  await customerForm.getByLabel('Limite de crédito (R$)').fill('250,00');
  await customerForm.getByRole('button', { name: 'Salvar cliente' }).click();
  await expect(a.getByRole('heading', {name: 'Cliente QA Playwright', exact: true})).toBeVisible();
  const clienteTabs=a.getByRole('navigation',{name:'Ficha do cliente'});
  await expect(clienteTabs.getByRole('button',{name:'Geral',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(clienteTabs.getByRole('button')).toHaveCount(4);
  await expect(a.locator('.cl-detail-kpis')).toHaveCount(0);
  await expect(a.getByRole('heading',{name:'Controle de crédito'})).toBeVisible();
  await expect(a.locator('.cl-compact-summary')).toContainText('250,00');
  await expect(a.getByRole('button',{name:'Salvar política de crédito'})).not.toBeVisible();
  await a.getByText('Alterar política de crédito',{exact:true}).click();
  await expect(a.getByLabel('Modalidade de crédito')).toHaveValue('LIMITADO');
  await expect(a.getByRole('button',{name:'Salvar política de crédito'})).toBeDisabled();
  await clienteTabs.getByRole('button',{name:'Compras',exact:true}).click();
  await expect(a.getByRole('heading',{name:'Histórico de compras'})).toBeVisible();
  await expect(a.locator('.cl-history-summary')).toContainText('Total em compras');
  await clienteTabs.getByRole('button',{name:'Geral',exact:true}).click();
  await testInfo.attach('ux02-cliente-desktop',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:393,height:851});
  await expect(clienteTabs.getByRole('button',{name:'Geral',exact:true})).toBeVisible();
  const clienteWidth=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
  expect(clienteWidth.scroll).toBeLessThanOrEqual(clienteWidth.viewport+4);
  await testInfo.attach('ux02-cliente-mobile',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:1440,height:900});
  await a.getByRole('button', {name: 'Voltar aos clientes',exact: true}).click();
  await expect(a.locator('table').getByText('Cliente QA Playwright')).toBeVisible();

  // Exercise backend/frontend suppliers contract including previously missing
  // inscrição estadual and address columns; check edit round-trip.
  await a.goto('/'+SLUG+'/fornecedores');
  await expect(a.getByRole('heading', { name: 'Fornecedores', exact: true })).toBeVisible();
  await a.getByRole('button', { name: 'Novo fornecedor' }).click();
  const supplierForm = a.getByRole('dialog');
  await supplierForm.getByLabel('Razão social').fill('Distribuidora Fornecedor QA');
  await supplierForm.getByLabel('CNPJ',{exact:true}).fill('98765432000198');
  await supplierForm.getByLabel('Inscrição estadual').fill('IE-TESTE-001');
  await supplierForm.getByLabel('Endereço completo').fill('Rua QA, 123');
  await supplierForm.getByRole('button', { name: 'Salvar fornecedor' }).click();
  await expect(a.getByRole('heading', {name: 'Distribuidora Fornecedor QA',exact: true})).toBeVisible();
  const fornecedorTabs=a.getByRole('navigation',{name:'Ficha do fornecedor'});
  await expect(fornecedorTabs.getByRole('button')).toHaveCount(4);
  await expect(fornecedorTabs.getByRole('button',{name:'Geral',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(a.getByRole('heading',{name:'Identificação',exact:true})).toBeVisible();
  await expect(a.getByRole('heading',{name:'Contato e endereço',exact:true})).toBeVisible();
  await expect(a.locator('.fo-ficha-fields').filter({hasText:'Inscrição estadual'})).toContainText('IE-TESTE-001');
  await expect(a.locator('.fo-ficha-fields').filter({hasText:'Endereço completo'})).toContainText('Rua QA, 123');
  await fornecedorTabs.getByRole('button',{name:'Compras',exact:true}).click();
  await expect(a.getByRole('heading',{name:'Pedidos de compra',exact:true})).toBeVisible();
  await fornecedorTabs.getByRole('button',{name:'Financeiro',exact:true}).click();
  await expect(a.getByRole('heading',{name:'Contas a pagar',exact:true})).toBeVisible();
  await fornecedorTabs.getByRole('button',{name:'Geral',exact:true}).click();
  await testInfo.attach('ux03-fornecedor-desktop',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:393,height:851});
  const fornecedorWidth=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
  expect(fornecedorWidth.scroll).toBeLessThanOrEqual(fornecedorWidth.viewport+4);
  await testInfo.attach('ux03-fornecedor-mobile',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:1440,height:900});
  await a.getByRole('button', {name: 'Fornecedores / Ficha',exact: true}).click();
  await expect(a.getByRole('button', {name: 'Abrir Distribuidora Fornecedor QA', exact: true})).toBeVisible();

  const suppliersResponse = await request.get(API+'/fornecedores', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer '+tokenAnterior },
  });
  expect(suppliersResponse.status()).toBe(200);
  const supplier = (await suppliersResponse.json() as Array<{
    razaoSocial:string;endereco:string;inscricaoEstadual:string
  }>).find(x=>x.razaoSocial==='Distribuidora Fornecedor QA');
  expect(supplier?.endereco).toBe('Rua QA, 123');
  expect(supplier?.inscricaoEstadual).toBe('IE-TESTE-001');

  await test.step('30: cotação real, proposta, conversão e reposição no navegador',async()=>{
    const h={'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior};
    const refsResponse=await request.get(API+'/compras/referencias',{headers:h});
    expect(refsResponse.status()).toBe(200);
    const refs=await refsResponse.json();
    const p=refs.produtos.find((x:{nome:string})=>x.nome==='Cerveja Teste Playwright 350ml');
    const f=refs.fornecedores.find((x:{razaoSocial:string})=>x.razaoSocial==='Distribuidora Fornecedor QA');
    expect(p).toBeTruthy();expect(f).toBeTruthy();
    await a.goto('/'+SLUG+'/compras');
    await expect(a.getByRole('heading',{name:'Gestão de Compras',exact:true})).toBeVisible();
    await expect(a.getByRole('region',{name:'Resumo de compras'})).toBeVisible();
    await a.getByRole('button',{name:'Cotações',exact:true}).click();
    await a.getByRole('button',{name:'Nova cotação',exact:true}).click();
    const nova=a.getByRole('dialog',{name:'Nova cotação'});
    await nova.getByLabel('Título',{exact:true}).fill('Cotação navegador QA 30');
    await nova.getByRole('combobox',{name:'Produto',exact:true}).selectOption(String(p.id));
    await nova.getByLabel('Unidades de estoque',{exact:true}).fill('8');
    await nova.getByRole('button',{name:'Adicionar produto',exact:true}).click();
    await nova.getByRole('button',{name:'Criar cotação',exact:true}).click();
    const ficha=a.getByRole('dialog',{name:'Cotação de compra'});
    await expect(ficha.getByRole('heading',{name:'Cotação navegador QA 30'})).toBeVisible();
    await ficha.getByRole('button',{name:'Registrar proposta',exact:true}).click();
    await ficha.getByRole('combobox',{name:'Fornecedor',exact:true}).selectOption(f.id);
    await ficha.getByLabel(/Custo unitário — Cerveja Teste Playwright/).fill('5,00');
    await ficha.getByLabel('Frete',{exact:true}).fill('4');
    await ficha.getByLabel('Desconto',{exact:true}).fill('2');
    await ficha.getByRole('button',{name:'Salvar proposta',exact:true}).click();
    await expect(ficha.getByRole('row').filter({hasText:f.razaoSocial})).toContainText(/42,00/);
    await ficha.getByRole('button',{name:'Escolher',exact:true}).click();
    await ficha.getByLabel('Justificativa',{exact:true}).fill('Proposta conferida no navegador');
    await ficha.getByRole('button',{name:'Aprovar e gerar pedido',exact:true}).click();
    await expect(ficha.getByRole('button',{name:'Abrir pedido gerado',exact:true})).toBeVisible();
    await ficha.getByRole('button',{name:'Abrir pedido gerado',exact:true}).click();
    await expect(a.getByRole('heading',{name:/Pedido #/})).toBeVisible();
    await expect(a.getByRole('button',{name:'Confirmar pedido',exact:true})).toBeVisible();
    const cotResponse=await request.get(API+'/compras-avancadas/cotacoes',{headers:h});
    expect(cotResponse.status()).toBe(200);
    const c=(await cotResponse.json()).itens.find((x:{titulo:string})=>x.titulo==='Cotação navegador QA 30');
    expect(c.status).toBe('CONVERTIDA');
    const pedidoResponse=await request.get(API+'/compras/'+c.compraId,{headers:h});
    expect(pedidoResponse.status()).toBe(200);
    const pedido=await pedidoResponse.json();expect(pedido.status).toBe('RASCUNHO');expect(Number(pedido.total)).toBe(42);expect(pedido.itens[0].unidades).toBe(8);
    await a.getByRole('button',{name:'Compras / Pedido',exact:true}).click();
    await a.getByRole('button',{name:'Reposição',exact:true}).click();
    await expect(a.getByRole('heading',{name:'Reposição planejada',exact:true})).toBeVisible();
    await expect(a.getByRole('row').filter({hasText:p.nome})).toBeVisible();
    await a.setViewportSize({width:393,height:851});
    await expect(a.getByRole('heading',{name:'Reposição planejada',exact:true})).toBeVisible();
    await testInfo.attach('compras-avancadas-mobile',{body:await a.screenshot(),contentType:'image/png'});
    await a.setViewportSize({width:1440,height:900});
    await a.getByRole('button',{name:'Desempenho de fornecedores',exact:true}).click();
    await expect(a.getByRole('heading',{name:'Desempenho dos fornecedores',exact:true})).toBeVisible();
  });

  // SaaS toggle must immediately govern both tenant navigation and server APIs.
  const adminLogin = await request.post(API+'/saas/auth/login', {
    data: { codigo: Number(process.env.E2E_SAAS_CODE), senha: process.env.E2E_SAAS_PASSWORD },
  });
  expect(adminLogin.status()).toBe(200);
  const platformToken = (await adminLogin.json() as {access_token:string}).access_token;
  const adminHeaders = { Authorization:'Bearer '+platformToken };
  const companies = await request.get(API+'/saas/admin/empresas',{headers:adminHeaders});
  expect(companies.status()).toBe(200);
  const enterprise = (await companies.json() as Array<{id:number;slug:string}>)
    .find(c=>c.slug===SLUG);
  expect(enterprise).toBeTruthy();
  const moduleToggle = API+'/saas/admin/empresas/'+enterprise!.id+'/modulos';
  const disabled = await request.patch(moduleToggle,{
    headers:adminHeaders,data:{modulo:'COMPRAS_FORNECEDORES',ativo:false},
  });
  expect(disabled.status()).toBe(200);
  try {
    const disabledModules = await request.get(API+'/auth/modulos',{
      headers:{'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior},
    });
    expect(disabledModules.status()).toBe(200);
    expect((await disabledModules.json() as {modulos:Record<string,boolean>}).modulos.COMPRAS_FORNECEDORES).toBe(false);
    // Even an already-authenticated user cannot open the disabled supplier page.
    await a.reload();
    await expect(a.getByRole('complementary',{name:'Menu da distribuidora'})
      .getByRole('link',{name:/Fornecedores/})).toHaveCount(0);
    await expect(a.getByRole('heading',{name:'Fornecedores', exact: true})).toHaveCount(0);
    await a.goto('/'+SLUG+'/fornecedores');
    await expect(a.getByRole('heading',{name:'Módulo não disponível'})).toBeVisible();
    const denied = await request.get(API+'/fornecedores',{
      headers:{'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior},
    });
    expect(denied.status()).toBe(403);
    const cotacaoNegada=await request.get(API+'/compras-avancadas/cotacoes',{headers:{'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior}});
    expect(cotacaoNegada.status()).toBe(403);
  } finally {
    const restored = await request.patch(moduleToggle,{
      headers:adminHeaders,data:{modulo:'COMPRAS_FORNECEDORES',ativo:true},
    });
    expect(restored.status()).toBe(200);
  }
  await a.reload();
  await expect(a.getByRole('heading',{name:'Fornecedores', exact:true })).toBeVisible();
  await expect(a.getByRole('complementary',{name:'Menu da distribuidora'})
    .getByRole('link',{name:/Fornecedores/})).toBeVisible();

  if(process.env.BEBFY_PEDIDOS_ATACADO_ENABLED==='true')await test.step('31–37: jornada comercial real no navegador',async()=>{
    const headers={'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior};
    const base='/atacado/comercial';
    const get=async(path:string)=>{const r=await request.get(API+path,{headers});expect(r.status(),await r.text()).toBe(200);return r.json()};
    const post=async(path:string,data:unknown)=>{const r=await request.post(API+path,{headers,data});expect(r.status(),await r.text()).toBe(201);return r.json()};
    const patch=async(path:string,data:unknown)=>{const r=await request.patch(API+path,{headers,data});expect(r.status(),await r.text()).toBe(200);return r.json()};
    const catalogoResponse=await request.get(API+'/saas/admin/modulos/catalogo',{headers:adminHeaders});
    expect(catalogoResponse.status()).toBe(200);
    const catalogo=await catalogoResponse.json();
    expect(catalogo.disponiveis).toContain('ROTAS_CAMINHOES');
    expect(catalogo.pendentes).toContain('PORTAL_B2B');
    expect(new Set([...catalogo.disponiveis,...catalogo.pendentes]).size).toBe(16);
    expect((await request.get(API+'/saas/admin/modulos/catalogo')).status()).toBe(401);
    const modulos=(await get('/auth/modulos')).modulos;
    const habilitar=['TABELA_PRECO_VOLUME','MULTI_DEPOSITOS','PEDIDOS_ATACADO','CREDITO_B2B','VASILHAMES_RETORNAVEIS','COMODATO_EQUIPAMENTOS','ROTAS_CAMINHOES'];
    for(const modulo of habilitar){const r=await request.patch(moduleToggle,{headers:adminHeaders,data:{modulo,ativo:true}});expect(r.status(),await r.text()).toBe(200)}
    // The server and UI must deny logistics when only the orders module is active.
    const bloquearRotas=await request.patch(moduleToggle,{headers:adminHeaders,data:{modulo:'ROTAS_CAMINHOES',ativo:false}});
    expect(bloquearRotas.status(),await bloquearRotas.text()).toBe(200);
    expect((await request.get(API+'/atacado/frota/veiculos',{headers})).status()).toBe(403);
    await a.goto('/'+SLUG+'/dashboard');
    await expect(a.getByRole('link',{name:'Veículos e motoristas',exact:true})).toHaveCount(0);
    const liberarRotas=await request.patch(moduleToggle,{headers:adminHeaders,data:{modulo:'ROTAS_CAMINHOES',ativo:true}});
    expect(liberarRotas.status(),await liberarRotas.text()).toBe(200);
    let jornadaConcluida=false;
    try{
      const ativos=(await get('/auth/modulos')).modulos;
      for(const m of habilitar)expect(ativos[m]).toBe(true);
      // Portal B2B is still pending; do not activate a release flag or simulate access.
      expect(ativos.PORTAL_B2B).not.toBe(true);
      expect((await request.get(API+'/atacado/portal-b2b/admin/compradores',{headers})).status()).toBe(403);
      await a.goto('/'+SLUG+'/portal-b2b');
      await expect(a.getByRole('heading',{name:'Módulo não disponível',exact:true})).toBeVisible();
      await expect(a.getByRole('link',{name:'Portal B2B',exact:true})).toHaveCount(0);
      await expect(a.getByRole('heading',{name:'Compradores e acessos',exact:true})).toHaveCount(0);
      const produto=(await get(base+'/referencias/produtos')).find((x:any)=>x.nome==='Cerveja Teste Playwright 350ml');
      const cliente=(await get(base+'/referencias/clientes')).find((x:any)=>x.nome==='Cliente QA Playwright');
      const funcionario=(await get(base+'/referencias/funcionarios')).find((x:any)=>x.codigo===1);
      expect(produto).toBeTruthy();expect(cliente).toBeTruthy();expect(funcionario).toBeTruthy();
      const tabela=await post(base+'/tabelas',{nome:'Tabela Comercial QA',descricao:null,ativo:true,vigenciaInicio:null,vigenciaFim:null,descontoMaximo:5});
      await patch(base+'/tabelas/'+tabela.id+'/faixas',{revisao:0,produtoId:produto.id,faixas:[{minimoUnidades:1,precoUnitario:10}]});
      const vendedor=await post(base+'/vendedores',{funcionarioId:funcionario.id,ativo:true,comissaoPercentual:3.5,territorio:null});
      const perfil=await post(base+'/clientes',{clienteId:cliente.id,tabelaId:tabela.id,vendedorId:vendedor.id,ativo:true,segmento:null,contatoCompras:null,emailCompras:null,prazoDias:30,pedidoMinimo:0,enderecoEntrega:'Endereço padrão QA',observacao:null});
      await a.goto('/'+SLUG+'/comercial');
      await expect(a.getByRole('heading',{name:'Gestão Comercial',exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Clientes B2B',exact:true}).click();
      const clienteLinha=a.getByRole('row').filter({hasText:cliente.nome});
      await clienteLinha.getByRole('button',{name:'Endereços e histórico'}).click();
      let dlg=a.getByRole('dialog');
      await dlg.getByRole('button',{name:'Novo endereço'}).click();
      await dlg.getByLabel('Nome da unidade').fill('Filial navegador QA');
      await dlg.getByLabel('Endereço completo').fill('Rua Comercial QA, 123');
      await dlg.getByRole('button',{name:'Salvar endereço'}).click();
      await expect(dlg.getByRole('row').filter({hasText:'Filial navegador QA'})).toBeVisible();
      const end=(await get(base+'/clientes/'+perfil.id+'/enderecos')).itens[0];
      expect(end.endereco).toBe('Rua Comercial QA, 123');
      await a.keyboard.press('Escape');
      if(await dlg.isVisible())await dlg.getByRole('button',{name:/fechar/i}).first().click();
      await a.getByRole('button',{name:'Orçamentos',exact:true}).click();
      await a.getByRole('button',{name:'Novo orçamento',exact:true}).click();
      dlg=a.getByRole('dialog');
      await dlg.getByLabel('Cliente B2B',{exact:true}).selectOption(perfil.id);
      await dlg.getByLabel('Endereço de entrega',{exact:true}).selectOption(end.id);
      await dlg.getByLabel('Pagamento',{exact:true}).selectOption('PRAZO');
      await dlg.getByRole('button',{name:'Buscar produtos',exact:true}).click();
      await dlg.getByLabel('Produto',{exact:true}).selectOption(String(produto.id));
      await dlg.getByLabel('Quantidade',{exact:true}).fill('5');
      await dlg.getByRole('button',{name:'Adicionar produto',exact:true}).click();
      await expect(dlg.getByRole('row').filter({hasText:produto.nome})).toBeVisible();
      await dlg.getByRole('button',{name:'Salvar orçamento',exact:true}).click();
      const linha=a.getByRole('row').filter({hasText:cliente.nome});
      await linha.getByRole('button',{name:'Consultar',exact:true}).click();
      dlg=a.getByRole('dialog');
      await expect(dlg).toContainText('Rua Comercial QA, 123');
      await expect(dlg.getByRole('button',{name:'Imprimir / salvar PDF'})).toBeEnabled();
      a.once('dialog',d=>d.accept());
      await dlg.getByRole('button',{name:'Converter em pedido'}).click();
      await expect(a.getByText('Pedido criado. Acesse a seção de pedidos para aprovar.')).toBeVisible();
      await a.getByRole('button',{name:'Pedidos e reservas',exact:true}).click();
      await a.getByRole('row').filter({hasText:cliente.nome}).getByRole('button',{name:'Consultar',exact:true}).click();
      dlg=a.getByRole('dialog');
      await expect(dlg.getByRole('table',{name:'Produtos do pedido'})).toBeVisible();
      const origemPedido=dlg.locator('.ca-order-origin');
      await expect(origemPedido).toHaveCount(1);
      await expect(origemPedido).not.toHaveAttribute('open','');
      await origemPedido.locator('summary').click();
      await expect(origemPedido.getByText(/Orçamento de origem:/)).toBeVisible();
      await origemPedido.locator('summary').click();
      await testInfo.attach('ux08-pedido-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await dlg.getByLabel('Depósito de origem').selectOption('principal-'+enterprise!.id);
      await dlg.getByRole('button',{name:'Consultar crédito atual'}).click();
      await expect(dlg).toContainText('Elegível na consulta');
      a.once('dialog',d=>d.accept());
      await dlg.getByRole('button',{name:'Aprovar e reservar'}).click();
      await expect(a.getByText('Pedido aprovado e mercadorias reservadas.')).toBeVisible();
      const pedido=(await get('/atacado/pedidos')).itens.find((p:any)=>p.perfilId===perfil.id);
      expect(pedido.status).toBe('RESERVADO');expect(Number(pedido.total)).toBe(50);
      const credito=await get(base+'/clientes/'+perfil.id+'/credito');expect(Number(credito.comprometido)).toBe(50);
      await testInfo.attach('comercial-pedidos-desktop',{body:await a.screenshot(),contentType:'image/png'});
      // A separação tem interface própria; a conferência exige outro operador.
      await a.goto('/'+SLUG+'/operacao-atacado');
      await expect(a.getByRole('heading',{name:'Operação de atacado',exact:true})).toBeVisible();
      const abrirOperacao=async()=>{
        await a.getByRole('row').filter({hasText:cliente.nome}).getByRole('button',{name:'Abrir pedido',exact:true}).click();
        return a.getByRole('dialog');
      };
      let opDlg=await abrirOperacao();
      await expect(opDlg.getByRole('table',{name:'Itens da operação'})).toBeVisible();
      await expect(opDlg.locator('.oa-progress-summary')).toContainText('Conferidas');
      await testInfo.attach('ux08-operacao-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:393,height:851});
      await expect(opDlg.getByRole('table',{name:'Itens da operação'})).toBeVisible();
      const larguraOperacao=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraOperacao.scroll).toBeLessThanOrEqual(larguraOperacao.viewport+4);
      await testInfo.attach('ux08-operacao-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:1440,height:900});
      await opDlg.getByRole('button',{name:'Iniciar separação',exact:true}).click();
      await expect(opDlg).toHaveCount(0);
      opDlg=await abrirOperacao();
      await expect(opDlg).toContainText('Em separação');
      await opDlg.getByRole('spinbutton',{name:/Quantidade de/}).fill('5');
      await opDlg.getByRole('button',{name:'Salvar quantidades',exact:true}).click();
      await expect(opDlg).toHaveCount(0);
      opDlg=await abrirOperacao();
      a.once('dialog',d=>d.accept());
      await opDlg.getByRole('button',{name:'Enviar para conferência',exact:true}).click();
      await expect(opDlg).toHaveCount(0);
      opDlg=await abrirOperacao();
      await expect(opDlg).toContainText('Em conferência');
      await expect(opDlg.getByRole('button',{name:'Finalizar conferência',exact:true})).toHaveCount(0);
      await testInfo.attach('atacado-operacao-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:393,height:851});
      await expect(opDlg.getByRole('button',{name:'Reabrir operação',exact:true})).toBeVisible();
      await testInfo.attach('atacado-operacao-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:1440,height:900});
      await opDlg.getByRole('button',{name:'Reabrir operação',exact:true}).click();
      await opDlg.getByRole('textbox',{name:'Motivo da devolução / reabertura'}).fill('Retorno físico QA');
      a.once('dialog',d=>d.accept());
      await opDlg.getByRole('button',{name:'Confirmar retorno',exact:true}).click();
      await expect(opDlg).toHaveCount(0);
      const fila=await get('/atacado/operacao');
      const retorno=fila.itens.find((p:any)=>p.id===pedido.id);
      expect(retorno.faseOperacional).toBe('AGUARDANDO');
      expect(retorno.itens.every((i:any)=>i.separadas===0&&i.conferidas===0)).toBe(true);
      await a.goto('/'+SLUG+'/comercial');
      await expect(a.getByRole('heading',{name:'Gestão Comercial',exact:true})).toBeVisible();

      await a.getByRole('button',{name:'Vendedores',exact:true}).click();
      await a.getByRole('button',{name:'Metas e comissões'}).click();
      dlg=a.getByRole('dialog');
      await expect(dlg).toContainText('Comissão prevista');
      await dlg.getByLabel('Meta mensal (R$)').fill('1000');
      await dlg.getByRole('button',{name:'Salvar meta mensal'}).click();
      await expect(dlg.getByText('Meta salva.')).toBeVisible();
      const mes=new Date(Date.now()-10800000).toISOString().slice(0,7);
      const desempenho=await get(base+'/vendedores/'+vendedor.id+'/desempenho?mes='+mes);
      expect(Number(desempenho.meta)).toBe(1000);expect(Number(desempenho.comissaoPrevista)).toBe(1.75);
      await a.setViewportSize({width:393,height:851});
      await expect(dlg.getByLabel('Meta mensal (R$)')).toBeVisible();
      await testInfo.attach('comercial-metas-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:1440,height:900});
      await a.keyboard.press('Escape');
      if(await dlg.isVisible())await dlg.getByRole('button',{name:/fechar/i}).first().click();
      await a.getByRole('button',{name:'Pedidos e reservas',exact:true}).click();
      await a.getByRole('row').filter({hasText:cliente.nome}).getByRole('button',{name:'Consultar',exact:true}).click();
      dlg=a.getByRole('dialog');
      await dlg.getByRole('button',{name:'Cancelar e liberar reserva'}).click();
      await dlg.getByLabel('Justificativa').fill('Encerramento de homologação QA');
      await dlg.getByRole('button',{name:'Confirmar cancelamento'}).click();
      await expect(a.getByText('Pedido cancelado.')).toBeVisible();
      expect((await get('/atacado/pedidos/'+pedido.id)).status).toBe('CANCELADO');
      expect(Number((await get(base+'/clientes/'+perfil.id+'/credito')).comprometido)).toBe(0);
      // Real second operator for independent checking; cash dispatch requires a recorded payment.
      const conferente=await post('/funcionarios',{nome:'Conferente Expedição QA',cpf:'55566677791',cargo:'GERENTE',descontoMaximo:0});
      const senhaTemp='CargaQa!2026A',senhaNova='CargaQa!2026B';
      await post('/funcionarios/'+conferente.id+'/acesso',{email:'conferente-expedicao@bebfy.invalid',senha:senhaTemp,codigo:981,permissoes:[]});
      const entrada=await request.post(API+'/auth/login',{headers:{'x-tenant':SLUG},data:{login:'981',senha:senhaTemp}});
      expect(entrada.status(),await entrada.text()).toBe(200);
      const inicial=await entrada.json();
      const troca=await request.post(API+'/auth/primeiro-acesso/alterar-senha',{headers:{'x-tenant':SLUG},data:{tokenTroca:inicial.tokenTroca,senhaAtual:senhaTemp,novaSenha:senhaNova,confirmarNovaSenha:senhaNova}});
      expect(troca.status(),await troca.text()).toBe(200);
      const segundo={'x-tenant':SLUG,Authorization:'Bearer '+(await troca.json()).access_token};
      const orc=await post('/atacado/orcamentos',{perfilId:perfil.id,enderecoId:end.id,validadeAte:new Date(Date.now()+86400000).toISOString().slice(0,10),itens:[{produtoId:produto.id,embalagemId:null,quantidade:1,descontoPercentual:0}],observacao:'Expedição navegador QA',pagamento:'AVISTA'});
      const novo=await post('/atacado/orcamentos/'+orc.id+'/converter',{revisao:orc.revisao});
      const reserva=await post('/atacado/pedidos/'+novo.id+'/aprovar',{revisao:novo.revisao,depositoId:'principal-'+enterprise!.id,horas:24});
      const rota='/atacado/operacao/'+novo.id;
      const item=reserva.itens[0];
      let fase=await post(rota+'/acao',{revisao:reserva.revisao,acao:'INICIAR'});
      fase=await post(rota+'/acao',{revisao:fase.revisao,acao:'SEPARAR',linhas:[{id:item.id,quantidade:1}]});
      fase=await post(rota+'/acao',{revisao:fase.revisao,acao:'ENVIAR_CONFERENCIA'});
      for(const acao of ['CONFERIR','FINALIZAR_CONFERENCIA']){
        const r=await request.post(API+rota+'/acao',{headers:segundo,data:{revisao:fase.revisao,acao,...(acao==='CONFERIR'?{linhas:[{id:item.id,quantidade:1}]}:{})}});
        expect(r.status(),await r.text()).toBe(201);fase=await r.json();
      }
      await a.goto('/'+SLUG+'/operacao-atacado');
      const abrirCarga=async()=>{await a.getByRole('row').filter({hasText:novo.id.slice(0,8)}).getByRole('button',{name:'Abrir pedido',exact:true}).click();return a.getByRole('dialog')};
      let carga=await abrirCarga();
      await carga.getByRole('button',{name:'Preparar expedição',exact:true}).click();
      await expect(carga.getByRole('heading',{name:'Prévia de carregamento'})).toBeVisible();
      await expect(carga.getByRole('button',{name:'Confirmar carregamento',exact:true})).toBeDisabled();
      for(const check of await carga.getByRole('checkbox',{name:/Verificar/}).all())await check.check();
      a.once('dialog',d=>d.accept());
      await carga.getByRole('button',{name:'Confirmar carregamento',exact:true}).click();
      await expect(carga).toHaveCount(0);
      carga=await abrirCarga();
      await carga.getByRole('button',{name:'Consultar carregamento',exact:true}).click();
      await expect(carga.getByRole('button',{name:'Autorizar saída definitiva'})).toBeDisabled();
      await carga.getByRole('button',{name:'Preparar recebimento'}).click();
      await expect(carga).toContainText('PENDENTE');
      const conta=(await get(rota+'/expedicao')).conta;
      expect(conta.status).toBe('PENDENTE');
      await patch('/financeiro/contas-receber/'+conta.id+'/receber',{});
      await carga.getByRole('button',{name:'Atualizar prévia'}).click();
      await expect(carga.getByRole('button',{name:'Autorizar saída definitiva'})).toBeEnabled();
      await testInfo.attach('expedicao-autorizacao-desktop',{body:await a.screenshot(),contentType:'image/png'});
      a.once('dialog',d=>d.accept());
      await carga.getByRole('button',{name:'Autorizar saída definitiva'}).click();
      await expect(carga).toHaveCount(0);
      carga=await abrirCarga();
      await carga.getByRole('button',{name:'Consultar expedição'}).click();
      await expect(carga.getByRole('heading',{name:'Romaneio de expedição'})).toBeVisible();
      await expect(carga.getByRole('button',{name:'Imprimir romaneio definitivo'})).toBeEnabled();
      await expect(carga.getByRole('button',{name:'Autorizar saída definitiva'})).toHaveCount(0);
      expect((await get(rota+'/expedicao')).natureza).toBe('EXPEDIDO');
      await a.setViewportSize({width:393,height:851});
      await expect(carga.getByRole('button',{name:'Imprimir romaneio definitivo'})).toBeVisible();
      await testInfo.attach('expedicao-romaneio-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:1440,height:900});
      await a.keyboard.press('Escape');


      // Stage 41: real browser CRUD, tenant API round-trip, documents and responsive layout.
      const frota='/atacado/frota';
      const motoristaFuncionario=await post('/funcionarios',{nome:'Motorista Frota QA Browser',cpf:'55566677792',cargo:'ENTREGADOR',descontoMaximo:0});
      await a.goto('/'+SLUG+'/frota-atacado');
      await expect(a.getByRole('heading',{name:'Gestão de frota',exact:true})).toBeVisible();
      await expect(a.getByRole('complementary',{name:'Menu da distribuidora'}).getByRole('link',{name:'Veículos e motoristas',exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Motoristas',exact:true}).click();
      await a.getByRole('button',{name:'Novo motorista',exact:true}).click();
      let frotaDlg=a.getByRole('dialog');
      await frotaDlg.getByRole('button',{name:'Motorista Frota QA Browser',exact:true}).click();
      await frotaDlg.getByLabel('Categoria da CNH',{exact:true}).selectOption('C');
      await frotaDlg.getByLabel('Validade da CNH',{exact:true}).fill('2099-12-31');
      await frotaDlg.getByRole('button',{name:'Salvar cadastro',exact:true}).click();
      await expect(frotaDlg).toHaveCount(0);
      const motorista=(await get(frota+'/motoristas')).itens.find((i:any)=>i.funcionarioId===motoristaFuncionario.id);
      expect(motorista.motivoIndisponibilidade).toBeNull();
      await a.getByRole('button',{name:'Veículos',exact:true}).click();
      await a.getByRole('button',{name:'Novo veículo',exact:true}).click();
      frotaDlg=a.getByRole('dialog');
      await frotaDlg.getByLabel('Placa',{exact:true}).fill('ABC1D23');
      await frotaDlg.getByLabel('Descrição',{exact:true}).fill('Caminhão Frota QA Browser');
      await frotaDlg.getByLabel('Capacidade de carga (kg)',{exact:true}).fill('5000');
      await frotaDlg.getByLabel('Capacidade de carga (litros)',{exact:true}).fill('3000');
      await frotaDlg.getByLabel('Licenciamento válido até',{exact:true}).fill('2099-12-31');
      await frotaDlg.getByRole('button',{name:'Motorista Frota QA Browser · CNH C',exact:true}).click();
      await frotaDlg.getByRole('button',{name:'Salvar cadastro',exact:true}).click();
      await expect(frotaDlg).toHaveCount(0);
      const veiculo=(await get(frota+'/veiculos?q=ABC1D23')).itens[0];
      expect(veiculo.motoristaId).toBe(motorista.id);
      expect(veiculo.capacidadeKg).toBe(5000);
      expect(veiculo.motivosIndisponibilidade).toEqual([]);
      const linhaFrota=a.getByRole('row').filter({hasText:'ABC1D23'});
      await expect(linhaFrota).toContainText('Disponível');
      await testInfo.attach('frota-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await linhaFrota.getByRole('button',{name:'Editar',exact:true}).click();
      frotaDlg=a.getByRole('dialog');
      await frotaDlg.getByLabel('Situação',{exact:true}).selectOption('MANUTENCAO');
      await frotaDlg.getByLabel('Licenciamento válido até',{exact:true}).fill('2020-01-01');
      await frotaDlg.getByRole('button',{name:'Salvar cadastro',exact:true}).click();
      await expect(frotaDlg).toHaveCount(0);
      await expect(linhaFrota).toContainText('Licenciamento vencido');
      await expect(linhaFrota).toContainText('Em manutenção');
      expect((await get(frota+'/veiculos?q=ABC1D23')).itens[0].motivosIndisponibilidade).toEqual(expect.arrayContaining(['Em manutenção','Licenciamento vencido']));
      await linhaFrota.getByRole('button',{name:'Histórico',exact:true}).click();
      frotaDlg=a.getByRole('dialog');
      await expect(frotaDlg).toContainText('ALTERAR VEICULO');
      expect((await get(frota+'/veiculos/'+veiculo.id+'/historico')).total).toBe(2);
      await a.keyboard.press('Escape');
      await expect(frotaDlg).toHaveCount(0);
      await a.setViewportSize({width:393,height:851});
      await expect(a.getByRole('heading',{name:'Gestão de frota',exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Motoristas',exact:true}).click();
      const linhaMotorista=a.getByRole('row').filter({hasText:'Motorista Frota QA Browser'});
      await linhaMotorista.getByRole('button',{name:'Editar',exact:true}).click();
      frotaDlg=a.getByRole('dialog');
      await frotaDlg.getByLabel('Validade da CNH',{exact:true}).fill('2020-01-01');
      await testInfo.attach('frota-motorista-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await frotaDlg.getByRole('button',{name:'Salvar cadastro',exact:true}).click();
      await expect(frotaDlg).toHaveCount(0);
      await expect(linhaMotorista).toContainText('CNH vencida');
      expect((await get(frota+'/motoristas?q=Motorista Frota QA Browser')).itens[0].motivoIndisponibilidade).toBe('CNH vencida');
      await a.getByRole('button',{name:'Veículos',exact:true}).click();
      await expect(linhaFrota).toContainText('CNH vencida');
      const frotaWidth=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(frotaWidth.scroll).toBeLessThanOrEqual(frotaWidth.viewport+4);
      await testInfo.attach('frota-veiculos-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:1440,height:900});
      // Stage 42: real dispatched order, fleet, load creation, revision, cancellation and departure.
      const mAtual=(await get(frota+'/motoristas?q=Motorista Frota QA Browser')).itens[0];
      await patch(frota+'/motoristas/'+motorista.id,{funcionarioId:motoristaFuncionario.id,categoriaCnh:'C',validadeCnh:'2099-12-31',ativo:true,disponivel:true,observacao:null,revisao:mAtual.revisao});
      const vAtual=(await get(frota+'/veiculos?q=ABC1D23')).itens[0];
      await patch(frota+'/veiculos/'+veiculo.id,{placa:'ABC1D23',descricao:'Caminhão Frota QA Browser',tipo:'CAMINHAO',capacidadeKg:5000,capacidadeLitros:3000,categoriaCnh:'C',licenciamentoAte:'2099-12-31',situacao:'DISPONIVEL',motoristaId:motorista.id,observacao:null,revisao:vAtual.revisao});
      const cargas='/atacado/cargas',depCarga='principal-'+enterprise!.id;
      await a.goto('/'+SLUG+'/cargas-atacado');
      await expect(a.getByRole('heading',{name:'Cargas e rotas',exact:true})).toBeVisible();
      await expect(a.getByRole('complementary',{name:'Menu da distribuidora'}).getByRole('link',{name:'Cargas e rotas',exact:true})).toBeVisible();
      const montar=async(nome:string)=>{
        await a.getByRole('button',{name:'Nova carga',exact:true}).click();
        const d=a.getByRole('dialog');
        await d.getByLabel('Descrição da carga',{exact:true}).fill(nome);
        await d.getByLabel('Depósito',{exact:true}).selectOption(depCarga);
        await d.getByLabel('Veículo',{exact:true}).selectOption(veiculo.id);
        await expect(d.getByLabel('Motorista',{exact:true})).toHaveValue(motorista.id);
        const pedidoCarga=d.getByRole('row').filter({hasText:novo.id.slice(0,8)});
        await pedidoCarga.getByRole('button',{name:'Adicionar pedido',exact:true}).click();
        await expect(d.getByRole('button',{name:'Salvar carga',exact:true})).toBeDisabled();
        await d.getByLabel('Peso bruto (kg) pedido 1',{exact:true}).fill('5001');
        await d.getByLabel('Volume ocupado (L) pedido 1',{exact:true}).fill('30');
        await expect(d.getByRole('button',{name:'Salvar carga',exact:true})).toBeDisabled();
        await d.getByLabel('Peso bruto (kg) pedido 1',{exact:true}).fill('10');
        await expect(d.getByRole('button',{name:'Salvar carga',exact:true})).toBeEnabled();
        await testInfo.attach('cargas-montagem-desktop',{body:await a.screenshot(),contentType:'image/png'});
        await d.getByRole('button',{name:'Salvar carga',exact:true}).click();
        await expect(d.getByRole('heading',{name:'Romaneio consolidado',exact:true})).toBeVisible();
        return d;
      };
      let cargaDlg=await montar('Carga QA Browser');
      const salva=(await get(cargas+'?q=Carga QA Browser')).itens[0];
      expect(salva.status).toBe('PLANEJADA');
      expect(salva.pesoGramas).toBe(10000);
      expect(salva.paradas[0].pedidoId).toBe(novo.id);
      expect((await get(cargas+'/pedidos-disponiveis?depositoId='+depCarga)).itens.some((p:any)=>p.id===novo.id)).toBe(false);
      await expect(cargaDlg.getByRole('button',{name:'Imprimir romaneio / PDF',exact:true})).toBeEnabled();
      await a.setViewportSize({width:393,height:851});
      await expect(cargaDlg.getByRole('heading',{name:'Romaneio consolidado',exact:true})).toBeVisible();
      await testInfo.attach('cargas-romaneio-mobile',{body:await a.screenshot(),contentType:'image/png'});
      const larguraCarga=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraCarga.scroll).toBeLessThanOrEqual(larguraCarga.viewport+4);
      await a.setViewportSize({width:1440,height:900});
      await cargaDlg.getByRole('button',{name:'Editar carga',exact:true}).click();
      await cargaDlg.getByLabel('Peso bruto (kg) pedido 1',{exact:true}).fill('12');
      await cargaDlg.getByRole('button',{name:'Salvar carga',exact:true}).click();
      await expect(cargaDlg.getByRole('heading',{name:'Romaneio consolidado',exact:true})).toBeVisible();
      expect((await get(cargas+'/'+salva.id)).pesoGramas).toBe(12000);
      await cargaDlg.getByRole('button',{name:'Cancelar carga',exact:true}).click();
      await cargaDlg.getByLabel('Motivo do cancelamento',{exact:true}).fill('Remontagem QA navegador');
      await cargaDlg.getByRole('button',{name:'Confirmar cancelamento',exact:true}).click();
      await expect(cargaDlg).toContainText('Cancelada');
      expect((await get(cargas+'/'+salva.id)).status).toBe('CANCELADA');
      await a.keyboard.press('Escape');
      await expect(cargaDlg).toHaveCount(0);
      cargaDlg=await montar('Rota QA Browser');
      a.once('dialog',d=>d.accept());
      await cargaDlg.getByRole('button',{name:'Iniciar rota',exact:true}).click();
      await expect(cargaDlg).toContainText('Em rota');
      await expect(cargaDlg.getByRole('button',{name:'Editar carga',exact:true})).toHaveCount(0);
      const iniciada=(await get(cargas+'?q=Rota QA Browser')).itens[0];
      expect(iniciada.status).toBe('EM_ROTA');
      expect(iniciada.iniciadoEm).toBeTruthy();
      await testInfo.attach('cargas-rota-iniciada-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.keyboard.press('Escape');
      // Stage 43: delivery operations through the real browser and API.
      const entregasAtacado='/atacado/entregas';
      await a.goto('/'+SLUG+'/entregas-atacado');
      await expect(a.getByRole('heading',{name:'Entregas de atacado',exact:true})).toBeVisible();
      await expect(a.locator('.ca-compact-summary')).toBeVisible();
      await expect(a.getByRole('complementary',{name:'Menu da distribuidora'}).getByRole('link',{name:'Entregas de atacado',exact:true})).toBeVisible();
      const linhaEntrega=a.getByRole('row').filter({hasText:'Rota QA Browser'});
      await expect(linhaEntrega).toBeVisible();
      await testInfo.attach('entregas-painel-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await linhaEntrega.getByRole('button',{name:'Acompanhar rota',exact:true}).click();
      const entregaDlg=a.getByRole('dialog');
      await expect(entregaDlg).toContainText('1 pendentes');
      await expect(entregaDlg.getByRole('button',{name:'Concluir rota',exact:true})).toBeDisabled();
      await entregaDlg.getByRole('button',{name:'Registrar ocorrência',exact:true}).click();
      await entregaDlg.getByLabel('Tipo de ocorrência',{exact:true}).selectOption('ATRASO');
      await expect(entregaDlg.getByRole('button',{name:'Confirmar registro',exact:true})).toBeDisabled();
      await entregaDlg.getByLabel('Descrição obrigatória',{exact:true}).fill('Atraso registrado em homologação');
      await entregaDlg.getByRole('button',{name:'Confirmar registro',exact:true}).click();
      await expect(entregaDlg).toContainText('Atraso registrado em homologação');
      await entregaDlg.getByRole('button',{name:'Confirmar entrega',exact:true}).click();
      await expect(entregaDlg.getByRole('button',{name:'Confirmar registro',exact:true})).toBeDisabled();
      await entregaDlg.getByLabel('Nome do recebedor',{exact:true}).fill('Recebedor QA Browser');
      await entregaDlg.getByLabel('Observações (opcional)',{exact:true}).fill('Entrega conferida pelo recebedor.');
      await testInfo.attach('entregas-confirmacao-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await entregaDlg.getByRole('button',{name:'Confirmar registro',exact:true}).click();
      await expect(entregaDlg.getByRole('button',{name:'Comprovante de entrega',exact:true})).toBeVisible();
      const entregueBrowser=await get(entregasAtacado+'/'+iniciada.id);
      expect(entregueBrowser.resumo).toEqual({total:1,pendentes:0,entregues:1,frustradas:0,ocorrencias:1});
      expect(entregueBrowser.paradas[0].recebedor).toBe('Recebedor QA Browser');
      await entregaDlg.getByRole('button',{name:'Comprovante de entrega',exact:true}).click();
      await expect(entregaDlg.getByText('Recebedor: Recebedor QA Browser',{exact:true})).toBeVisible();
      await expect(entregaDlg.getByRole('button',{name:'Imprimir comprovante / PDF',exact:true})).toBeEnabled();
      await testInfo.attach('entregas-comprovante-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:393,height:851});
      await expect(entregaDlg.getByText('Recebedor: Recebedor QA Browser',{exact:true})).toBeVisible();
      await testInfo.attach('entregas-comprovante-mobile',{body:await a.screenshot(),contentType:'image/png'});
      const larguraEntrega=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraEntrega.scroll).toBeLessThanOrEqual(larguraEntrega.viewport+4);
      await entregaDlg.getByRole('button',{name:'Voltar à rota',exact:true}).click();
      await expect(entregaDlg.getByRole('button',{name:'Concluir rota',exact:true})).toBeEnabled();
      await testInfo.attach('entregas-rota-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:1440,height:900});
      a.once('dialog',d=>d.accept());
      await entregaDlg.getByRole('button',{name:'Concluir rota',exact:true}).click();
      await expect(entregaDlg.getByRole('button',{name:'Concluir rota',exact:true})).toHaveCount(0);
      expect((await get(entregasAtacado+'/'+iniciada.id)).status).toBe('CONCLUIDA');
      await a.keyboard.press('Escape');
      await a.getByLabel('Situação da rota',{exact:true}).selectOption('CONCLUIDA');
      await expect(linhaEntrega).toContainText('Concluída');
      await testInfo.attach('entregas-historico-desktop',{body:await a.screenshot(),contentType:'image/png'});
      // Stage 44: physical returns for the real paid and delivered order.
      await a.goto('/'+SLUG+'/devolucoes-atacado');
      await expect(a.getByRole('heading',{name:'Devoluções e retornos',exact:true})).toBeVisible();
      await expect(a.locator('.ca-compact-summary')).toBeVisible();
      await expect(a.getByRole('complementary',{name:'Menu da distribuidora'}).getByRole('link',{name:'Devoluções e retornos',exact:true})).toBeVisible();
      const devolucoesUrl='/atacado/devolucoes';
      const paradaRetorno=iniciada.paradas[0].id;
      const linhaRetorno=a.getByRole('row').filter({hasText:'Rota QA Browser'});
      await expect(linhaRetorno).toBeVisible();
      await testInfo.attach('devolucoes-painel-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await linhaRetorno.getByRole('button',{name:'Conferir devoluções',exact:true}).click();
      const retornoDlg=a.getByRole('dialog');
      const antesRetorno=await get(devolucoesUrl+'/paradas/'+paradaRetorno);
      const saldoRetorno=antesRetorno.linhas.reduce((s:number,l:any)=>s+l.disponivel,0);
      expect(saldoRetorno).toBeGreaterThan(0);
      await retornoDlg.getByRole('button',{name:'Nova conferência',exact:true}).click();
      await expect(retornoDlg.getByRole('button',{name:'Salvar conferência',exact:true})).toBeDisabled();
      await retornoDlg.getByLabel('Motivo da devolução',{exact:true}).selectOption('ACORDO_COMERCIAL');
      const qtdRetorno=retornoDlg.getByLabel('Disponível lote 1',{exact:true});
      await qtdRetorno.fill(String(antesRetorno.linhas[0].disponivel+1));
      await retornoDlg.getByLabel('Justificativa da devolução',{exact:true}).fill('Retorno físico de mercadoria QA Browser');
      await expect(retornoDlg.getByRole('button',{name:'Salvar conferência',exact:true})).toBeDisabled();
      await qtdRetorno.fill('1');
      await expect(retornoDlg.getByRole('button',{name:'Salvar conferência',exact:true})).toBeEnabled();
      await testInfo.attach('devolucoes-conferencia-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:393,height:851});
      await expect(retornoDlg.getByRole('heading',{name:'Conferência de retorno',exact:true})).toBeVisible();
      await testInfo.attach('devolucoes-conferencia-mobile',{body:await a.screenshot(),contentType:'image/png'});
      const larguraRetorno=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraRetorno.scroll).toBeLessThanOrEqual(larguraRetorno.viewport+4);
      await retornoDlg.getByRole('button',{name:'Salvar conferência',exact:true}).click();
      await expect(retornoDlg.getByRole('button',{name:'Aprovar devolução',exact:true})).toBeVisible();
      const conferidaBrowser=(await get(devolucoesUrl+'/paradas/'+paradaRetorno)).devolucoes[0];
      expect(conferidaBrowser.status).toBe('CONFERIDA');
      await expect(retornoDlg.getByRole('button',{name:'Nova conferência',exact:true})).toBeDisabled();
      await retornoDlg.getByRole('button',{name:'Cancelar conferência',exact:true}).click();
      await retornoDlg.getByLabel('Motivo do cancelamento',{exact:true}).fill('Recontagem física QA Browser');
      await retornoDlg.getByRole('button',{name:'Confirmar cancelamento',exact:true}).click();
      await expect(retornoDlg.getByText('Cancelada',{exact:true})).toBeVisible();
      await retornoDlg.getByRole('button',{name:'Nova conferência',exact:true}).click();
      await retornoDlg.getByLabel('Motivo da devolução',{exact:true}).selectOption('ACORDO_COMERCIAL');
      await retornoDlg.getByLabel('Disponível lote 1',{exact:true}).fill('1');
      await retornoDlg.getByLabel('Justificativa da devolução',{exact:true}).fill('Retorno conferido QA Browser');
      await retornoDlg.getByRole('button',{name:'Salvar conferência',exact:true}).click();
      await expect(retornoDlg.getByRole('button',{name:'Aprovar devolução',exact:true})).toBeVisible();
      await a.setViewportSize({width:1440,height:900});
      a.once('dialog',d=>d.accept());
      await retornoDlg.getByRole('button',{name:'Aprovar devolução',exact:true}).click();
      await expect(retornoDlg.getByText('Aplicada',{exact:true})).toBeVisible();
      const depoisRetorno=await get(devolucoesUrl+'/paradas/'+paradaRetorno);
      const aplicadaBrowser=depoisRetorno.devolucoes.find((d:any)=>d.status==='APLICADA');
      expect(aplicadaBrowser).toBeTruthy();
      expect(aplicadaBrowser.financeiro.contaPagarId).toBeTruthy();
      expect(Number(aplicadaBrowser.financeiro.reembolso)).toBeGreaterThan(0);
      expect(depoisRetorno.linhas.reduce((s:number,l:any)=>s+l.disponivel,0)).toBe(saldoRetorno-1);
      await expect(retornoDlg.getByText('Reembolso gerado:',{exact:false})).toBeVisible();
      await testInfo.attach('devolucoes-historico-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.keyboard.press('Escape');
      // Stage 45: reconcile completed route without duplicating the original payment or return.
      await a.goto('/'+SLUG+'/acertos-atacado');
      await expect(a.getByRole('heading',{name:'Acerto de cargas',exact:true})).toBeVisible();
      await expect(a.getByRole('complementary',{name:'Menu da distribuidora'}).getByRole('link',{name:'Acerto de cargas',exact:true})).toBeVisible();
      const acertosUrl='/atacado/acertos',fichaAcerto=acertosUrl+'/cargas/'+iniciada.id;
      const linhaAcerto=a.getByRole('row').filter({hasText:'Rota QA Browser'});
      await expect(linhaAcerto).toContainText('Pendente');
      await testInfo.attach('acerto-painel-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await linhaAcerto.getByRole('button',{name:'Consultar acerto',exact:true}).click();
      const acertoDlg=a.getByRole('dialog');
      await expect(acertoDlg.getByRole('heading',{name:'Conferência da carga',exact:true})).toBeVisible();
      const previaAcerto=(await get(fichaAcerto)).previa;
      expect(previaAcerto.bloqueios).toEqual([]);
      expect(previaAcerto.totais.retornadas).toBe(1);
      expect(Number(previaAcerto.totais.reembolsoPendente)).toBeGreaterThan(0);
      expect(previaAcerto.recebimentos).toEqual([]);
      await acertoDlg.getByRole('button',{name:'Abrir acerto',exact:true}).click();
      const concluirAcerto=acertoDlg.getByRole('button',{name:'Concluir acerto',exact:true});
      await expect(concluirAcerto).toBeDisabled();
      await acertoDlg.getByLabel('Observação do acerto',{exact:true}).fill('Prestação de contas conferida QA Browser');
      await acertoDlg.getByLabel('Valor conferido Dinheiro',{exact:true}).fill('10');
      await expect(concluirAcerto).toBeDisabled();
      await acertoDlg.getByLabel('Valor conferido Dinheiro',{exact:true}).fill('0');
      await expect(concluirAcerto).toBeEnabled();
      await testInfo.attach('acerto-conferencia-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:393,height:851});
      await expect(acertoDlg.getByRole('heading',{name:'Conferência da carga',exact:true})).toBeVisible();
      await testInfo.attach('acerto-conferencia-mobile',{body:await a.screenshot(),contentType:'image/png'});
      const larguraAcerto=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraAcerto.scroll).toBeLessThanOrEqual(larguraAcerto.viewport+4);
      a.once('dialog',d=>d.accept());
      await concluirAcerto.click();
      await expect(acertoDlg.getByRole('heading',{name:'Comprovante de acerto',exact:true})).toBeVisible();
      const acertoFinal=(await get(fichaAcerto)).acerto;
      expect(acertoFinal.status).toBe('CONCLUIDO');
      expect(acertoFinal.snapshot.totais.retornadas).toBe(1);
      expect(acertoFinal.snapshot.totais).toEqual(previaAcerto.totais);
      expect(Number(acertoFinal.snapshot.conferencia.conferido)).toBe(0);
      expect((await get(devolucoesUrl+'/paradas/'+paradaRetorno)).devolucoes.find((d:any)=>d.id===aplicadaBrowser.id).financeiro).toEqual(aplicadaBrowser.financeiro);
      await expect(acertoDlg.getByRole('button',{name:'Imprimir comprovante / PDF',exact:true})).toBeEnabled();
      await testInfo.attach('acerto-comprovante-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:1440,height:900});
      await testInfo.attach('acerto-comprovante-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.keyboard.press('Escape');
      await a.getByLabel('Situação do acerto',{exact:true}).selectOption('CONCLUIDO');
      await expect(linhaAcerto).toContainText('Concluído');
      // Stage 46: actual returnable balance and manual follow-up, without changing finance.
      const vr='/produtos/vasilhames',tipoRetornavel=await post(vr+'/tipos',{nome:'Garrafa QA Browser'});
      const emprestimo={clienteId:cliente.id,tipoVasilhameId:tipoRetornavel.id,tipo:'EMPRESTIMO_SAIDA',quantidade:4,observacao:'Empréstimo QA Browser',chaveOperacao:crypto.randomUUID()};
      await post(vr+'/movimentacao',emprestimo);
      await a.goto('/'+SLUG+'/vasilhames');
      await expect(a.getByRole('heading',{name:'Vasilhames e Retornáveis',exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Gestão avançada',exact:true}).click();
      await a.getByLabel('Pesquisar retornáveis',{exact:true}).fill(cliente.nome);
      await a.getByRole('button',{name:'Pesquisar',exact:true}).click();
      await a.getByLabel('Filtrar tipo de vasilhame',{exact:true}).selectOption(String(tipoRetornavel.id));
      const linhaPosse=a.getByRole('row').filter({hasText:cliente.nome});
      await expect(linhaPosse).toBeVisible();
      await expect(linhaPosse.getByRole('cell').nth(1)).toHaveText('4');
      await testInfo.attach('retornaveis-gerencial-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await linhaPosse.getByRole('button',{name:'Detalhar posse',exact:true}).click();
      const posseDlg=a.getByRole('dialog');
      await expect(posseDlg.getByRole('heading',{name:'Posição detalhada de retornáveis',exact:true})).toBeVisible();
      await expect(posseDlg.getByRole('button',{name:'Imprimir posição',exact:true})).toBeEnabled();
      await posseDlg.getByRole('button',{name:'Iniciar acompanhamento',exact:true}).click();
      await expect(posseDlg.getByRole('button',{name:'Salvar acompanhamento',exact:true})).toBeDisabled();
      await posseDlg.getByLabel('Tipo a acompanhar',{exact:true}).selectOption(String(tipoRetornavel.id));
      await posseDlg.getByLabel('Prazo de devolução',{exact:true}).fill('2099-12-01');
      await posseDlg.getByLabel('Observação inicial',{exact:true}).fill('Combinar retirada QA Browser');
      await posseDlg.getByRole('button',{name:'Salvar acompanhamento',exact:true}).click();
      await expect(posseDlg.getByRole('heading',{name:'Histórico de acompanhamento',exact:true})).toBeVisible();
      const acompanhamento=(await get(vr+'/acompanhamentos?clienteId='+cliente.id)).itens.find((x:any)=>x.tipoVasilhameId===tipoRetornavel.id);
      expect(acompanhamento.quantidadeInicial).toBe(4);
      const acUrl=vr+'/acompanhamentos/'+acompanhamento.id;
      await posseDlg.getByLabel('Observação do contato ou evento',{exact:true}).fill('Contato telefônico QA Browser');
      await posseDlg.getByLabel('Canal de contato',{exact:true}).selectOption('TELEFONE');
      // Wait for the actual event response and the rendered history, not the editable textarea.
      const respostaCONTATO=a.waitForResponse(response=>response.request().method()==='POST'&&new URL(response.url()).pathname.endsWith(acUrl+'/eventos'));
      await posseDlg.getByRole('button',{name:'Registrar evento',exact:true}).click();
      const eventoCONTATO=await respostaCONTATO;
      expect(eventoCONTATO.status(),await eventoCONTATO.text()).toBe(201);
      expect(await eventoCONTATO.json()).toMatchObject({status:'ABERTO',revisao:1});
      await expect(posseDlg.locator('.rg-evento').filter({hasText:'Contato telefônico QA Browser'})).toBeVisible();
      await posseDlg.getByLabel('Tipo de registro',{exact:true}).selectOption('REAGENDAMENTO');
      await posseDlg.getByLabel('Novo prazo',{exact:true}).fill('2099-12-15');
      await posseDlg.getByLabel('Observação do contato ou evento',{exact:true}).fill('Novo prazo combinado QA Browser');
      // Wait for the actual event response and the rendered history, not the editable textarea.
      const respostaREAGENDAMENTO=a.waitForResponse(response=>response.request().method()==='POST'&&new URL(response.url()).pathname.endsWith(acUrl+'/eventos'));
      await posseDlg.getByRole('button',{name:'Registrar evento',exact:true}).click();
      const eventoREAGENDAMENTO=await respostaREAGENDAMENTO;
      expect(eventoREAGENDAMENTO.status(),await eventoREAGENDAMENTO.text()).toBe(201);
      expect(await eventoREAGENDAMENTO.json()).toMatchObject({status:'ABERTO',revisao:2});
      await expect(posseDlg.locator('.rg-evento').filter({hasText:'Novo prazo combinado QA Browser'})).toBeVisible();
      await posseDlg.getByLabel('Tipo de registro',{exact:true}).selectOption('RESOLUCAO');
      await posseDlg.getByLabel('Observação do contato ou evento',{exact:true}).fill('Conferência de retorno QA Browser');
      await expect(posseDlg.getByRole('button',{name:'Registrar evento',exact:true})).toBeDisabled();
      await a.setViewportSize({width:393,height:851});
      await expect(posseDlg.getByRole('heading',{name:'Histórico de acompanhamento',exact:true})).toBeVisible();
      await testInfo.attach('retornaveis-acompanhamento-mobile',{body:await a.screenshot(),contentType:'image/png'});
      const larguraPosse=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraPosse.scroll).toBeLessThanOrEqual(larguraPosse.viewport+4);
      // Use the existing stock movement endpoint; settling the follow-up must not change the ledger.
      await post(vr+'/movimentacao',{...emprestimo,tipo:'DEVOLUCAO_ENTRADA',chaveOperacao:crypto.randomUUID()});
      await posseDlg.getByRole('button',{name:'Atualizar saldo',exact:true}).click();
      await expect(posseDlg.getByText('0 un. em posse',{exact:true})).toBeVisible();
      await posseDlg.getByLabel('Tipo de registro',{exact:true}).selectOption('RESOLUCAO');
      await posseDlg.getByLabel('Observação do contato ou evento',{exact:true}).fill('Retorno físico confirmado QA Browser');
      a.once('dialog',d=>d.accept());
      // Wait for the actual event response and the rendered history, not the editable textarea.
      const respostaRESOLUCAO=a.waitForResponse(response=>response.request().method()==='POST'&&new URL(response.url()).pathname.endsWith(acUrl+'/eventos'));
      await posseDlg.getByRole('button',{name:'Registrar evento',exact:true}).click();
      const eventoRESOLUCAO=await respostaRESOLUCAO;
      expect(eventoRESOLUCAO.status(),await eventoRESOLUCAO.text()).toBe(201);
      expect(await eventoRESOLUCAO.json()).toMatchObject({status:'RESOLVIDO',revisao:3});
      await expect(posseDlg.locator('.rg-evento').filter({hasText:'Retorno físico confirmado QA Browser'})).toBeVisible();
      await expect(posseDlg.locator('.vc-balance')).toContainText('Resolvido');
      await expect(posseDlg.getByRole('button',{name:'Registrar evento',exact:true})).toHaveCount(0);
      const resolvido=await get(acUrl);
      expect(resolvido.acompanhamento.status).toBe('RESOLVIDO');expect(resolvido.saldoAtual).toBe(0);expect(resolvido.historico.total).toBe(4);
      await a.setViewportSize({width:1440,height:900});
      await testInfo.attach('retornaveis-historico-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.keyboard.press('Escape');
      await a.getByRole('button',{name:'Acompanhamentos',exact:true}).click();
      await a.getByLabel('Situação do acompanhamento',{exact:true}).selectOption('RESOLVIDO');
      await expect(a.getByRole('row').filter({hasText:cliente.nome})).toContainText('Resolvido');
      // Stage 47: actual equipment custody lifecycle via the browser.
      const co='/comodatos';
      await a.goto('/'+SLUG+'/comodatos');
      await expect(a.getByRole('heading',{name:'Gestão de comodatos',exact:true})).toBeVisible();
      await expect(a.locator('.co-compact-summary')).toBeVisible();
      await expect(a.getByRole('complementary',{name:'Menu da distribuidora'}).getByRole('link',{name:'Comodatos',exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Novo equipamento',exact:true}).click();
      const coDlg=a.getByRole('dialog');
      await coDlg.getByLabel('Patrimônio',{exact:true}).fill('FR-QA-BROWSER');
      await coDlg.getByLabel('Tipo de equipamento',{exact:true}).fill('Freezer QA Browser');
      await coDlg.getByLabel('Marca',{exact:true}).fill('QA');
      await coDlg.getByLabel('Modelo',{exact:true}).fill('Horizontal');
      await coDlg.getByLabel('Número de série',{exact:true}).fill('SERIE-QA-BROWSER');
      await coDlg.getByLabel('Valor de referência',{exact:true}).fill('1500.50');
      await coDlg.getByRole('button',{name:'Confirmar operação',exact:true}).click();
      const coLinha=a.getByRole('row').filter({hasText:'FR-QA-BROWSER'});
      await expect(coLinha).toContainText('Disponível');
      const bemQa=(await get(co+'/equipamentos?q=FR-QA-BROWSER')).itens[0],bemUrl=co+'/equipamentos/'+bemQa.id;
      await testInfo.attach('comodatos-painel-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await coLinha.getByRole('button',{name:'Consultar equipamento',exact:true}).click();
      await coDlg.getByRole('button',{name:'Ceder equipamento',exact:true}).click();
      await expect(coDlg.getByRole('button',{name:'Confirmar operação',exact:true})).toBeDisabled();
      await coDlg.getByLabel('Pesquisar cliente para comodato',{exact:true}).fill(cliente.nome);
      await coDlg.getByRole('button',{name:'Buscar cliente',exact:true}).click();
      await coDlg.getByRole('button',{name:new RegExp(cliente.nome)}).click();
      await coDlg.getByLabel('Endereço de instalação',{exact:true}).fill('Rua QA, 100');
      await coDlg.getByLabel('Recebedor',{exact:true}).fill('Responsável QA');
      await coDlg.getByLabel('Vencimento',{exact:true}).fill('2099-12-01');
      await testInfo.attach('comodatos-cessao-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await coDlg.getByRole('button',{name:'Confirmar operação',exact:true}).click();
      await expect(coLinha).toContainText('Cedido');
      const cessaoQa=(await get(bemUrl)).contrato;
      expect(cessaoQa.clienteId).toBe(cliente.id);
      await coLinha.getByRole('button',{name:'Consultar equipamento',exact:true}).click();
      await expect(coDlg.getByRole('button',{name:'Ceder equipamento',exact:true})).toHaveCount(0);
      await coDlg.getByRole('button',{name:'Ver contrato ativo',exact:true}).click();
      await expect(coDlg.getByRole('button',{name:'Imprimir termo / PDF',exact:true})).toBeEnabled();
      await coDlg.getByRole('button',{name:'Renovar prazo',exact:true}).click();
      await coDlg.getByLabel('Novo vencimento',{exact:true}).fill('2099-12-15');
      await coDlg.getByLabel('Justificativa',{exact:true}).fill('Prorrogação QA Browser');
      await coDlg.getByRole('button',{name:'Confirmar operação',exact:true}).click();
      await expect(coDlg).toHaveCount(0);
      await expect.poll(async()=> (await get(co+'/contratos/'+cessaoQa.id)).revisao).toBe(1);
      await a.getByRole('button',{name:'Contratos',exact:true}).click();
      await coLinha.getByRole('button',{name:'Consultar contrato',exact:true}).click();
      await a.setViewportSize({width:393,height:851});
      await expect(coDlg.getByRole('heading',{name:'Contrato de comodato',exact:true})).toBeVisible();
      await testInfo.attach('comodatos-contrato-mobile',{body:await a.screenshot(),contentType:'image/png'});
      const larguraCo=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraCo.scroll).toBeLessThanOrEqual(larguraCo.viewport+4);
      await coDlg.getByRole('button',{name:'Registrar devolução',exact:true}).click();
      await coDlg.getByLabel('Condição do equipamento',{exact:true}).selectOption('AVARIADO');
      await coDlg.getByLabel('Observação da devolução',{exact:true}).fill('Avaria identificada QA Browser');
      await coDlg.getByRole('button',{name:'Confirmar operação',exact:true}).click();
      await expect(coLinha).toContainText('Devolvido');
      await a.setViewportSize({width:1440,height:900});
      await a.getByRole('button',{name:'Equipamentos',exact:true}).click();
      await expect(coLinha).toContainText('Inativo');
      await coLinha.getByRole('button',{name:'Consultar equipamento',exact:true}).click();
      await expect(coDlg.getByRole('button',{name:'Reativar',exact:true})).toBeDisabled();
      await coDlg.getByRole('button',{name:'Abrir manutenção',exact:true}).click();
      await coDlg.getByLabel('Descrição da manutenção',{exact:true}).fill('Reparo de avaria QA Browser');
      await coDlg.getByRole('button',{name:'Confirmar operação',exact:true}).click();
      await expect(coLinha).toContainText('Em manutenção');
      await coLinha.getByRole('button',{name:'Consultar equipamento',exact:true}).click();
      await coDlg.getByRole('button',{name:'Ver manutenção aberta',exact:true}).click();
      await coDlg.getByRole('button',{name:'Concluir manutenção',exact:true}).click();
      await coDlg.getByLabel('Condição do equipamento',{exact:true}).selectOption('BOM');
      await coDlg.getByLabel('Custo informado (R$)',{exact:true}).fill('123.45');
      await coDlg.getByLabel('Resultado da manutenção',{exact:true}).fill('Equipamento testado QA Browser');
      await coDlg.getByRole('button',{name:'Confirmar operação',exact:true}).click();
      await expect(coLinha).toContainText('Disponível');
      const bemFinal=await get(bemUrl);
      expect(bemFinal.equipamento).toMatchObject({status:'DISPONIVEL',condicao:'BOM',revisao:4});
      expect(bemFinal.contrato).toBeNull();expect(bemFinal.manutencao).toBeNull();expect(bemFinal.historico.total).toBe(6);
      await coLinha.getByRole('button',{name:'Consultar equipamento',exact:true}).click();
      await expect(coDlg.getByRole('button',{name:'Ceder equipamento',exact:true})).toBeEnabled();
      await testInfo.attach('comodatos-historico-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.keyboard.press('Escape');
      // Stage 48: verify analytical views against real financial titles and partial settlements.
      const fin='/financeiro',avFin=fin+'/avancado',diaFin=(n:number)=>new Date(Date.now()-10800000+n*86400000).toISOString().slice(0,10);
      const tituloFin=await post(fin+'/contas-receber',{descricao:'Carteira atrasada QA Browser',valor:100.10,dataVencimento:diaFin(-35),clienteId:cliente.id});
      await post(fin+'/contas-receber/'+tituloFin.id+'/baixas',{principal:20.05,forma:'DINHEIRO',chaveOperacao:crypto.randomUUID()});
      await post(fin+'/contas-pagar',{descricao:'Projeção despesa QA Browser',valor:30.15,dataVencimento:diaFin(2)});
      const carteiraFin=await get(avFin+'/carteira?tipo=RECEBER&faixa=DE_31_A_60&q=Carteira%20atrasada%20QA%20Browser');
      expect(carteiraFin.total).toBe(1);expect(carteiraFin.itens[0]).toMatchObject({id:tituloFin.id,saldo:'80.05',diasAtraso:35});
      await a.goto('/'+SLUG+'/financeiro');
      await expect(a.getByRole('heading',{name:'Gestão Financeira',exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Gestão avançada',exact:true}).click();
      await expect(a.getByRole('heading',{name:'Projeção de títulos em aberto',exact:true})).toBeVisible();
      await a.getByLabel('Horizonte financeiro',{exact:true}).selectOption('7');
      await expect(a.getByRole('heading',{name:'Calendário financeiro',exact:true})).toBeVisible();
      await expect(a.getByRole('button',{name:'Imprimir projeção',exact:true})).toBeEnabled();
      const projFin=await get(avFin+'/projecao?dias=7');
      expect(projFin.projecao).toHaveLength(7);
      expect(Number(projFin.vencidos.receber.valor)).toBeGreaterThanOrEqual(80.05);
      expect(Number(projFin.projecao[2].pagar.valor)).toBeGreaterThanOrEqual(30.15);
      await expect(a.getByText('7 dias exibidos',{exact:true})).toBeVisible();
      await testInfo.attach('financeiro-avancado-projecao-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.getByRole('button',{name:'Carteira e atrasos',exact:true}).click();
      await a.getByLabel('Tipo de carteira',{exact:true}).selectOption('RECEBER');
      await a.getByLabel('Faixa de vencimento',{exact:true}).selectOption('DE_31_A_60');
      await a.getByLabel('Pesquisar análise financeira',{exact:true}).fill('Carteira atrasada QA Browser');
      await a.getByRole('button',{name:'Pesquisar',exact:true}).click();
      const linhaFin=a.getByRole('row').filter({hasText:'Carteira atrasada QA Browser'});
      await expect(linhaFin).toContainText('80,05');await expect(linhaFin).toContainText('31 a 60 dias de atraso');
      await expect(a.getByRole('button',{name:'Imprimir página',exact:true})).toBeEnabled();
      await testInfo.attach('financeiro-avancado-carteira-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:393,height:851});
      await expect(a.getByRole('heading',{name:'Carteira de títulos',exact:true})).toBeVisible();
      const larguraFin=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraFin.scroll).toBeLessThanOrEqual(larguraFin.viewport+4);
      await testInfo.attach('financeiro-avancado-carteira-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.getByRole('button',{name:'Análise de recebíveis',exact:true}).click();
      await a.getByLabel('Início dos recebíveis',{exact:true}).fill(diaFin(-7));
      await a.getByLabel('Fim dos recebíveis',{exact:true}).fill(diaFin(0));
      await a.getByRole('button',{name:'Pesquisar',exact:true}).click();
      await expect(a.getByText('Saldo conhecido',{exact:true}).first()).toBeVisible();
      await expect(a.getByRole('button',{name:'Imprimir página',exact:true})).toBeEnabled();
      await a.setViewportSize({width:1440,height:900});
      await testInfo.attach('financeiro-avancado-recebiveis-desktop',{body:await a.screenshot(),contentType:'image/png'});
      // Stage 49: BI uses the actual commercial and stock events from the preceding journey.
      const biDia=diaFin(0),biInicio=diaFin(-6),biRoot='/relatorios/bi';
      const bi=await get(biRoot+'/painel?inicio='+biInicio+'&fim='+biDia);
      expect(bi.serie).toHaveLength(7);
      expect(Number(bi.canais.find((x:any)=>x.canal==='ATACADO').valor)).toBeGreaterThan(0);
      expect(Number(bi.devolucoes.valor)).toBeGreaterThan(0);
      expect(bi.produtos.some((x:any)=>x.produtoId===produto.id)).toBe(true);
      await a.goto('/'+SLUG+'/relatorios');
      await expect(a.getByRole('heading',{name:'Central de relatórios e DRE',exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Inteligência gerencial',exact:true}).click();
      await expect(a.getByRole('heading',{name:'Inteligência gerencial',exact:true})).toBeVisible();
      await a.getByLabel('Data inicial do BI',{exact:true}).fill(biInicio);
      await a.getByLabel('Data final do BI',{exact:true}).fill(biDia);
      await a.getByRole('button',{name:'Aplicar período',exact:true}).click();
      await expect(a.getByRole('heading',{name:'Evolução comercial diária',exact:true})).toBeVisible();
      await expect(a.getByRole('button',{name:'Imprimir análise',exact:true})).toBeEnabled();
      await expect(a.getByText('7 dias',{exact:true})).toBeVisible();
      await testInfo.attach('bi-comercial-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.getByRole('button',{name:'Produtos e margem',exact:true}).click();
      await expect(a.getByRole('row').filter({hasText:produto.nome})).toBeVisible();
      await expect(a.getByText('Não é lucro líquido',{exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Clientes',exact:true}).click();
      await expect(a.getByRole('row').filter({hasText:cliente.nome})).toBeVisible();
      await a.getByRole('button',{name:'Vendedores',exact:true}).click();
      await expect(a.getByText('Vendedores no ranking',{exact:true})).toBeVisible();
      await a.getByRole('button',{name:'Inteligência de estoque',exact:true}).click();
      await a.getByLabel('Período de saídas',{exact:true}).selectOption('30');
      await a.getByLabel('Pesquisar produto no BI',{exact:true}).fill(produto.nome);
      await a.getByRole('button',{name:'Pesquisar',exact:true}).click();
      const biProduto=a.getByRole('row').filter({hasText:produto.nome});
      await expect(biProduto).toBeVisible();
      const biEst=await get(biRoot+'/estoque?dias=30&q='+encodeURIComponent(produto.nome));
      expect(biEst.itens.some((x:any)=>x.id===produto.id&&x.saidasBrutas>0)).toBe(true);
      await expect(a.getByRole('button',{name:'Imprimir página',exact:true})).toBeEnabled();
      await testInfo.attach('bi-estoque-desktop',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:393,height:851});
      await expect(a.getByRole('heading',{name:'Inteligência de estoque',exact:true})).toBeVisible();
      const larguraBi=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
      expect(larguraBi.scroll).toBeLessThanOrEqual(larguraBi.viewport+4);
      await testInfo.attach('bi-estoque-mobile',{body:await a.screenshot(),contentType:'image/png'});
      await a.setViewportSize({width:1440,height:900});
      await a.getByRole('button',{name:'Voltar ao catálogo',exact:true}).click();
      await expect(a.getByRole('heading',{name:'Central de relatórios e DRE',exact:true})).toBeVisible();
      jornadaConcluida=true;
    }finally{
      // The CI database is disposable. Preserve the original assertion if the journey failed with an active reservation.
      // Restore original module settings after a successful journey.
      for(const modulo of [...habilitar].reverse())if(jornadaConcluida&&!modulos[modulo]){
        const r=await request.patch(moduleToggle,{headers:adminHeaders,data:{modulo,ativo:false}});
        expect(r.status(),await r.text()).toBe(200);
      }
    }
  });

  await a.goto('/'+SLUG+'/lotes');
  await expect(a.getByRole('heading', { name: 'Lotes e validade' })).toBeVisible();
  await a.getByRole('button', { name: 'Novo lote' }).click();
  const lotForm = a.getByRole('dialog');
  await lotForm.locator('#cadastro-produtoId').selectOption({index:1});
  await lotForm.locator('#cadastro-numeroLote').fill('LOTE-QA-2026');
  await lotForm.locator('#cadastro-quantidade').fill('12');
  await lotForm.locator('#cadastro-dataVencimento').fill('2027-10-15');
  await lotForm.getByRole('button', { name: 'Salvar cadastro' }).click();
  await expect(a.locator('table').getByText('LOTE-QA-2026')).toBeVisible();
  const lotResponse = await request.get(API+'/lotes', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer '+tokenAnterior },
  });
  expect(lotResponse.status()).toBe(200);
  expect((await lotResponse.json() as Array<{numeroLote:string}>)
    .some(l=>l.numeroLote==='LOTE-QA-2026')).toBe(true);

  // The same lot is available from its own product card, without navigating to the lot registry.
  const loteFicha=(await lotResponse.json() as Array<{numeroLote:string;produtoId:number;produto:{nome:string}}>).find(l=>l.numeroLote==='LOTE-QA-2026')!;
  const consultaFicha=await request.get(API+'/lotes/produto/'+loteFicha.produtoId,{headers:{'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior}});
  expect(consultaFicha.status()).toBe(200);
  expect(await consultaFicha.json()).toEqual(expect.arrayContaining([expect.objectContaining({numeroLote:'LOTE-QA-2026',quantidade:12,fornecedor:null})]));
  await a.goto('/'+SLUG+'/produtos');
  const consultaPaginada=a.waitForResponse(r=>{const u=new URL(r.url());return u.pathname==='/produtos/gestao/paginados'&&u.searchParams.get('q')===loteFicha.produto.nome&&r.request().method()==='GET';});
  await a.getByRole('textbox',{name:'Buscar produtos'}).fill(loteFicha.produto.nome);
  const paginaProdutos=await consultaPaginada;
  expect(paginaProdutos.status()).toBe(200);
  const corpoPagina=await paginaProdutos.json();
  expect(corpoPagina.limite).toBe(8);
  expect(corpoPagina.itens.length).toBeLessThanOrEqual(8);
  expect(corpoPagina.itens).toEqual(expect.arrayContaining([expect.objectContaining({id:loteFicha.produtoId})]));
  expect(corpoPagina.resumo.total).toBeGreaterThanOrEqual(corpoPagina.total);
  await expect(a.getByRole('region',{name:'Resumo dos produtos'})).toBeVisible();
  await a.getByRole('button',{name:'Abrir '+loteFicha.produto.nome,exact:true}).click();
  const secoesProduto=a.getByRole('navigation',{name:'Seções da ficha'});
  await expect(secoesProduto.getByRole('button')).toHaveCount(4);
  await expect(secoesProduto.getByRole('button',{name:'Geral',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(a.getByRole('table',{name:'Lotes do produto'}).getByText('LOTE-QA-2026',{exact:true})).toBeVisible();
  await expect(a.getByRole('region',{name:'Ficha gerencial do produto'})).toHaveCount(0);
  await a.getByRole('button',{name:'Estoque e lotes',exact:true}).click();
  const tabelaFicha=a.getByRole('table',{name:'Lotes do produto'});
  const linhaFicha=tabelaFicha.getByRole('row').filter({hasText:'LOTE-QA-2026'});
  await expect(linhaFicha).toContainText('15/10/2027');
  await expect(linhaFicha).toContainText('12');
  await expect(linhaFicha).toContainText('Não informado');
  // UX01: compare the management card with its real tenant-scoped API.
  const gerencialResponse=await request.get(API+'/produtos/'+loteFicha.produtoId+'/ficha-gerencial',{headers:{'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior}});
  expect(gerencialResponse.status(),await gerencialResponse.text()).toBe(200);
  const gerencial=await gerencialResponse.json() as {periodo:{dias:number};compras:{total:number;itens:{id:number}[]}|null;varejo:{linhas:number;unidadesEstoqueConhecidas:number}|null};
  expect(gerencial.periodo.dias).toBe(30);
  expect(Boolean(gerencial.compras||gerencial.varejo)).toBe(true);
  await a.getByRole('button',{name:'Histórico',exact:true}).click();
  await a.getByRole('button',{name:'Compras e desempenho',exact:true}).click();
  const fichaGerencial=a.getByRole('region',{name:'Ficha gerencial do produto'});
  await expect(fichaGerencial).toBeVisible();
  if(gerencial.compras){
    await expect(fichaGerencial.getByText(gerencial.compras.total+' registro(s) válido(s).',{exact:false})).toBeVisible();
    if(gerencial.compras.itens.length){
      await expect(fichaGerencial.getByRole('table',{name:'Recebimentos do produto'}).locator('tbody tr')).toHaveCount(gerencial.compras.itens.length);
    }else{
      await expect(fichaGerencial.getByText('Nenhum recebimento de compra válido encontrado.')).toBeVisible();
    }
  }
  if(gerencial.varejo){
    await expect(fichaGerencial.getByRole('heading',{name:'Desempenho do varejo'})).toBeVisible();
    await expect(fichaGerencial.locator('.bp-mini').filter({hasText:'Unidades de estoque conhecidas'}).locator('strong')).toHaveText(gerencial.varejo.unidadesEstoqueConhecidas.toLocaleString('pt-BR'));
    await fichaGerencial.getByLabel('Período do varejo').selectOption('7');
    await expect(fichaGerencial.getByText(/Últimos 7 dias/)).toBeVisible();
    await fichaGerencial.getByLabel('Período do varejo').selectOption('30');
    await expect(fichaGerencial.getByText(/Últimos 30 dias/)).toBeVisible();
  }
  await expect(fichaGerencial.getByRole('button',{name:'Atualizar ficha'})).toBeEnabled();
  await a.setViewportSize({width:393,height:851});
  await expect(fichaGerencial).toBeVisible();
  const larguraFicha=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
  expect(larguraFicha.scroll).toBeLessThanOrEqual(larguraFicha.viewport+4);
  await testInfo.attach('ux01-ficha-gerencial-mobile',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:1440,height:900});
  // Real manual inventory adjustment must persist a tenant-scoped movement
  // AND update the product stock atomically.
  const stockBeforeResponse = await request.get(API+'/produtos', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer '+tokenAnterior },
  });
  expect(stockBeforeResponse.status()).toBe(200);
  const stockBefore = (await stockBeforeResponse.json() as Array<{
    id:number;nome:string;estoqueAtual:number
  }>).find(x=>x.nome==='Cerveja Teste Playwright 350ml');
  expect(stockBefore).toBeDefined();
  await a.goto('/'+SLUG+'/estoque');
  await expect(a.getByRole('heading', { name: 'Gestão de Estoque e Inventário' })).toBeVisible();
  await expect(a.getByRole('region',{name:'Resumo do estoque'})).toBeVisible();
  await expect(a.locator('.es-kpis')).toHaveCount(0);
  await a.getByRole('button', { name: 'Ajuste de estoque', exact:true }).click();
  const movement = a.getByRole('dialog');
  await movement.locator('select').first().selectOption(String(stockBefore!.id));
  await movement.locator('select').nth(1).selectOption('AJUSTE_ENTRADA');
  await movement.locator('input[type="number"]').fill('3');
  await movement.getByLabel('Motivo',{exact:true}).fill('Ajuste QA integração');
  await movement.getByRole('button', { name: 'Registrar movimentação' }).click();
  await expect(a.getByRole('status')).toContainText('Movimentação registrada e saldo atualizado.');
  const stockAfterResponse = await request.get(API+'/produtos', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer '+tokenAnterior },
  });
  expect(stockAfterResponse.status()).toBe(200);
  const stockAfter = (await stockAfterResponse.json() as Array<{
    id:number;estoqueAtual:number
  }>).find(x=>x.id===stockBefore!.id);
  expect(stockAfter?.estoqueAtual).toBe(stockBefore!.estoqueAtual+3);
  const movementsResponse = await request.get(API+'/movimentacoes-estoque', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer '+tokenAnterior },
  });
  expect(movementsResponse.status()).toBe(200);
  expect((await movementsResponse.json() as Array<{produtoId:number;quantidade:number}>)
    .some(x=>x.produtoId===stockBefore!.id&&x.quantidade===3)).toBe(true);

  await a.goto('/'+SLUG+'/funcionarios');
  await expect(a.getByRole('heading', { name: 'Funcionários e permissões' })).toBeVisible();
  await a.getByRole('button', { name: 'Novo funcionário' }).click();
  const employeeForm=a.getByRole('dialog');
  await employeeForm.getByLabel(/Nome completo/).fill('Operador Cadastro QA');
  await employeeForm.getByLabel(/CPF/).fill('77799911122');
  await employeeForm.getByLabel(/Cargo/).selectOption('OPERADOR_CAIXA');
  await employeeForm.getByLabel('Configurar acesso logo após salvar').uncheck();
  await employeeForm.getByRole('button', { name: 'Salvar funcionário' }).click();
  await expect(a.locator('table').getByText('Operador Cadastro QA')).toBeVisible();
  await a.getByRole('button',{name:'Consultar Operador Cadastro QA',exact:true}).click();
  const fichaFuncionario=a.getByRole('dialog',{name:'Ficha · Operador Cadastro QA'});
  const tabsFuncionario=fichaFuncionario.getByRole('navigation',{name:'Ficha do funcionário'});
  await expect(tabsFuncionario.getByRole('button')).toHaveCount(4);
  await expect(tabsFuncionario.getByRole('button',{name:'Geral',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(fichaFuncionario.getByText('Dados cadastrais',{exact:true})).toBeVisible();
  await tabsFuncionario.getByRole('button',{name:'Acesso',exact:true}).click();
  await expect(fichaFuncionario.getByText('Sem acesso',{exact:true})).toBeVisible();
  await expect(fichaFuncionario.getByRole('button',{name:'Configurar acesso'})).toBeVisible();
  await tabsFuncionario.getByRole('button',{name:'Permissões',exact:true}).click();
  await expect(fichaFuncionario.getByText('0 permissões configuradas.')).toBeVisible();
  await tabsFuncionario.getByRole('button',{name:'Sessão',exact:true}).click();
  await expect(fichaFuncionario.getByText('Sem sessão',{exact:true})).toBeVisible();
  await tabsFuncionario.getByRole('button',{name:'Geral',exact:true}).click();
  await testInfo.attach('ux04-funcionario-desktop',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:393,height:851});
  await expect(tabsFuncionario.getByRole('button',{name:'Geral',exact:true})).toBeVisible();
  const funcionarioWidth=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
  expect(funcionarioWidth.scroll).toBeLessThanOrEqual(funcionarioWidth.viewport+4);
  await testInfo.attach('ux04-funcionario-mobile',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:1440,height:900});
  await fichaFuncionario.getByRole('button',{name:'Fechar',exact:true}).click();

  const employees = await request.get(API+'/funcionarios', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer '+tokenAnterior },
  });
  expect(employees.status()).toBe(200);
  const employee = (await employees.json() as Array<{
    id:string;nome:string;ativo:boolean;usuario?:unknown
  }>).find(x=>x.nome==='Operador Cadastro QA');
  expect(employee?.ativo).toBe(true);
  expect(employee?.usuario).toBeNull();
  // The users endpoint must not expose password hashes.
  expect(await employees.text()).not.toMatch(/"senha"\s*:/);

  // Complete a mixed packaging sale, verify the actual stock and cancel it before legacy cash totals.
  const packageHeaders={'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior};
  const packageProductResponse=await request.get(API+'/produtos',{headers:packageHeaders});
  expect(packageProductResponse.status()).toBe(200);
  const packageProduct=(await packageProductResponse.json() as Array<{id:number;nome:string;estoqueAtual:number}>).find(p=>p.nome==='Cerveja Teste Playwright 350ml')!;
  expect(packageProduct).toBeDefined();
  const saldoOriginal=packageProduct.estoqueAtual;
  const pack=await request.post(API+'/produtos/'+packageProduct.id+'/embalagens',{headers:packageHeaders,data:{nome:'Caixa QA',codigoBarras:'7890000000026',fatorConversao:2,precoVenda:25,ativo:true}});
  expect(pack.status()).toBe(201);
  const packId=(await pack.json()).id;
  // Complete real counter sales through the current two-step checkout.
  await a.goto('/'+SLUG+'/pdv');
  await expect(a.getByRole('heading', { name: 'Frente de Caixa' })).toBeVisible();
  await a.getByLabel('Saldo inicial (R$)').fill('20,00');
  await a.getByRole('button', { name: 'Abrir meu caixa' }).click();
  const search = a.getByLabel('Buscar produto ou código de barras');
  await search.fill('7890000000026');
  await search.press('Enter');
  await expect(a.getByRole('region',{name:'Catálogo de produtos'})).toBeVisible();
  await expect(a.getByRole('region',{name:'Venda atual'})).toBeVisible();
  await expect(a.getByRole('status',{name:'Total a receber'})).toBeVisible();
  const cart=a.locator('.pdv3-cart-table');
  await expect(cart.getByText(/Caixa QA/)).toBeVisible();
  await search.fill('Cerveja Teste Playwright 350ml');
  await a.getByLabel('Adicionar embalagem de Cerveja Teste Playwright 350ml').selectOption(packId);
  await expect(cart.locator('tbody tr')).toHaveCount(1);
  await expect(cart.locator('.pdv3-qty b')).toHaveText('2');
  await a.getByRole('button',{name:'Adicionar unidade de Cerveja Teste Playwright 350ml'}).click();
  await expect(cart.locator('tbody tr')).toHaveCount(2);
  await a.getByRole('button',{name:'Receber venda'}).click();
  const packPay=a.getByRole('dialog',{name:'Recebimento da venda'});
  await expect(packPay.locator('.pdv3-payment-total')).toBeVisible();
  await expect(packPay.getByRole('button',{name:'Confirmar venda',exact:true})).toBeEnabled();
  await testInfo.attach('ux07-recebimento-desktop',{body:await a.screenshot(),contentType:'image/png'});
  await packPay.getByRole('button',{name:'Dinheiro',exact:true}).click();
  const vendaResponse=a.waitForResponse(r=>r.request().method()==='POST'&&new URL(r.url()).pathname==='/vendas');
  await packPay.getByRole('button',{name:'Confirmar venda'}).click();
  const vendaPack=await vendaResponse;
  expect(vendaPack.status()).toBe(201);
  const vendaPackData=await vendaPack.json();
  expect(Number(vendaPackData.valorTotal)).toBe(62.5);
  expect(vendaPackData.itens).toEqual(expect.arrayContaining([
    expect.objectContaining({produtoId:packageProduct.id,embalagemIdSnapshot:packId,embalagemNomeSnapshot:'Caixa QA',fatorConversaoSnapshot:2,quantidade:2,unidadesEstoque:4}),
    expect.objectContaining({produtoId:packageProduct.id,quantidade:1,unidadesEstoque:1})
  ]));
  const saldo=async()=>{
    const r=await request.get(API+'/produtos/'+packageProduct.id,{headers:packageHeaders});
    expect(r.status()).toBe(200);
    return (await r.json()).estoqueAtual;
  };
  expect(await saldo()).toBe(saldoOriginal-5);
  const reciboPack=a.getByRole('dialog',{name:'Venda realizada'});
  await expect(reciboPack.getByText(/COMPROVANTE NÃO FISCAL/i).first()).toBeVisible();
  // The printable receipt is intentionally hidden on screen; printing clones its content.
  await expect(reciboPack.getByRole('button',{name:'Imprimir comprovante não fiscal',exact:true})).toBeEnabled();
  await expect(reciboPack.locator('.print-area').getByText(/2× Cerveja Teste Playwright 350ml · Caixa QA/)).toHaveCount(1);
  await expect(reciboPack.locator('.bf-receipt-print')).toBeHidden();
  // P07: exercise the actual isolated printing pipeline, replacing only the
  // native print dialog (unavailable in headless Chromium). Preserve the
  // generated document before simulating the browser's afterprint event.
  const perfilResponse=await request.get(API+'/configuracoes/impressao',{headers:packageHeaders});
  expect(perfilResponse.status()).toBe(200);
  const perfilVenda=(await perfilResponse.json()).perfis.venda;
  const areaImpressao=(perfilVenda.orientacao==='PAISAGEM'&&perfilVenda.altura!==null?perfilVenda.altura:perfilVenda.largura)-perfilVenda.esquerda-perfilVenda.direita;
  await a.evaluate(()=>{
    const root=document.documentElement;
    root.removeAttribute('data-qa-print');
    const observer=new MutationObserver(()=>{
      const frame=document.querySelector<HTMLIFrameElement>('iframe[title="Impressão Bebfy"]');
      const win=frame?.contentWindow;
      if(!frame||!win)return;
      observer.disconnect();
      win.print=()=>{
        const doc=frame.contentDocument!;
        root.setAttribute('data-qa-print',JSON.stringify({
          title:doc.title,lang:doc.documentElement.lang,text:doc.body.textContent??'',
          css:doc.querySelector('style')?.textContent??'',
          receipts:doc.querySelectorAll('main .print-area').length,
          controls:doc.querySelectorAll('button,input,select,textarea,script,iframe,object,embed').length,
          operatorFields:doc.querySelectorAll('[data-print-option="operador"]').length,
          addressFields:doc.querySelectorAll('[data-print-option="endereco"]').length,
          footerFields:doc.querySelectorAll('[data-print-option="rodape"],[data-print-brand-footer]').length
        }));
        win.dispatchEvent(new Event('afterprint'));
      };
    });
    observer.observe(document.body,{childList:true});
  });
  await reciboPack.getByRole('button',{name:'Imprimir comprovante não fiscal',exact:true}).click();
  await expect(a.locator('html')).toHaveAttribute('data-qa-print',/COMPROVANTE NÃO FISCAL/i);
  const impresso=JSON.parse((await a.locator('html').getAttribute('data-qa-print'))!);
  expect(impresso.lang).toBe('pt-BR');
  expect(impresso.title).toContain('Comprovante de venda não fiscal');
  expect(impresso.receipts).toBe(1);
  expect(impresso.controls).toBe(0);
  expect(impresso.text).toContain('2× Cerveja Teste Playwright 350ml · Caixa QA');
  expect(impresso.text).toContain('62,50');
  expect(impresso.css).toContain('body{width:'+areaImpressao+'mm;');
  expect(impresso.css).toContain('margin:'+perfilVenda.superior+'mm '+perfilVenda.direita+'mm '+perfilVenda.inferior+'mm '+perfilVenda.esquerda+'mm');
  if(!perfilVenda.operador)expect(impresso.operatorFields).toBe(0);
  if(!perfilVenda.endereco)expect(impresso.addressFields).toBe(0);
  if(!perfilVenda.rodape)expect(impresso.footerFields).toBe(0);
  await expect(a.locator('iframe[title="Impressão Bebfy"]')).toHaveCount(0);
  await expect(reciboPack.locator('.bf-receipt-print')).toBeHidden();
  await a.evaluate(()=>document.documentElement.removeAttribute('data-qa-print'));

  const receiptPackResponse=await request.get(API+'/vendas/'+vendaPackData.id+'/comprovante',{headers:packageHeaders});
  expect(receiptPackResponse.status()).toBe(200);
  expect((await receiptPackResponse.json()).itens).toEqual(expect.arrayContaining([
    expect.objectContaining({descricao:'Cerveja Teste Playwright 350ml',unidade:'Caixa QA',quantidade:2,fatorConversao:2,total:50})
  ]));
  await a.getByRole('button',{name:'Iniciar nova venda'}).click();
  await a.goto('/'+SLUG+'/vendas');
  await a.getByRole('button',{name:'Detalhes da venda '+vendaPackData.codigoVenda,exact:true}).click();
  const detalhePack=a.getByRole('dialog',{name:'Venda #'+vendaPackData.codigoVenda,exact:true});
  await expect(detalhePack.getByText('Caixa QA',{exact:true})).toBeVisible();
  await expect(detalhePack.getByText('4 unidades de estoque',{exact:true})).toBeVisible();
  await expect(detalhePack.getByRole('table',{name:'Produtos vendidos'})).toBeVisible();
  await expect(detalhePack.getByRole('heading',{name:'Pagamentos',exact:true})).toBeVisible();
  await expect(detalhePack.getByRole('heading',{name:'Resumo da venda',exact:true})).toBeVisible();
  const operacaoVenda=detalhePack.locator('details').filter({has: a.getByText('Dados da operação',{exact:true})});
  await expect(operacaoVenda).toHaveCount(1);
  await expect(operacaoVenda).not.toHaveAttribute('open','');
  await operacaoVenda.locator('summary').click();
  await expect(operacaoVenda.getByText('Caixa',{exact:true})).toBeVisible();
  await operacaoVenda.locator('summary').click();
  await testInfo.attach('ux05-venda-desktop',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:393,height:851});
  await expect(detalhePack.getByRole('table',{name:'Produtos vendidos'})).toBeVisible();
  const vendaWidth=await a.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
  expect(vendaWidth.scroll).toBeLessThanOrEqual(vendaWidth.viewport+4);
  await testInfo.attach('ux05-venda-mobile',{body:await a.screenshot(),contentType:'image/png'});
  await a.setViewportSize({width:1440,height:900});
  await detalhePack.getByRole('button',{name:'Cancelar venda',exact:true}).click();
  await a.getByRole('button',{name:'Confirmar cancelamento',exact:true}).click();
  await expect(a.getByText('Venda cancelada e estoque atualizado.',{exact:true})).toBeVisible();
  expect(await saldo()).toBe(saldoOriginal);
  const cancelada=await request.get(API+'/vendas/'+vendaPackData.id,{headers:packageHeaders});
  expect(cancelada.status()).toBe(200);
  expect((await cancelada.json()).status).toBe('CANCELADA');
  await a.goto('/'+SLUG+'/pdv');
  await expect(a.getByRole('heading',{name:'Frente de Caixa'})).toBeVisible();
  await search.fill('Cerveja Teste Playwright 350ml');
  await a.getByRole('button', { name: 'Adicionar unidade de Cerveja Teste Playwright 350ml' }).click();
  await a.getByRole('button', { name: 'Receber venda' }).click();
  const pay = a.getByRole('dialog', {name:'Recebimento da venda'});
  await pay.getByRole('button', {name:'Dinheiro',exact:true}).click();
  await pay.getByRole('button', { name: 'Confirmar venda' }).click();
  await expect(a.getByText(/Venda #.*registrada com sucesso/)).toBeVisible();
  await expect(a.getByRole('dialog',{name:'Venda realizada'}).getByText(/COMPROVANTE NÃO FISCAL/i).first()).toBeVisible();
  await a.getByRole('button',{name:'Iniciar nova venda'}).click();

  await search.fill('Cerveja Teste Playwright 350ml');
  await a.getByRole('button', { name: 'Adicionar unidade de Cerveja Teste Playwright 350ml' }).click();
  const customerOptions = a.getByLabel(/Cliente \(obrigatório para fiado\)/);
  const qaOption = customerOptions.locator('option').filter({hasText:'Cliente QA Playwright'});
  await expect(qaOption).toHaveCount(1);
  await customerOptions.selectOption(await qaOption.getAttribute('value') as string);
  await a.getByRole('button', {name:'Receber venda'}).click();
  await pay.getByRole('button', {name:'Fiado',exact:true}).click();
  await pay.getByRole('button', {name:'Confirmar venda'}).click();
  await expect(a.getByText(/Venda #.*registrada com sucesso/)).toBeVisible();
  await a.getByRole('button',{name:'Iniciar nova venda'}).click();

  const clients = await request.get(API + '/clientes', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer ' + tokenAnterior },
  });
  expect(clients.status()).toBe(200);
  const clienteQa = (await clients.json() as Array<{id:string;nome:string;saldoDevedor:number|string}>)
    .find(c=>c.nome==='Cliente QA Playwright');
  expect(clienteQa).toBeDefined();
  expect(Number(clienteQa!.saldoDevedor)).toBe(12.5);

  await a.goto('/'+SLUG+'/fiados');
  await expect(a.getByRole('heading', { name: /Fiados e recebimentos/i })).toBeVisible();
  await a.getByRole('button', { name: 'Receber pagamento',exact:true }).click();
  const receive=a.getByRole('dialog',{name:'Receber pagamento de fiado'});
  await receive.getByRole('combobox').filter({has:a.locator('option').filter({hasText:'Cliente QA Playwright'})}).selectOption(clienteQa!.id);
  await receive.getByRole('button',{name:'Quitar total'}).click();
  await receive.getByRole('button',{name:'Dinheiro',exact:true}).click();
  await receive.getByRole('button', { name: 'Confirmar recebimento' }).click();
  await expect(a.getByText('Recebimento registrado.',{exact:true})).toBeVisible();
  const afterCredit = await request.get(API+'/clientes',{headers:{'x-tenant':SLUG,Authorization:'Bearer '+tokenAnterior}});
  expect(afterCredit.status()).toBe(200);
  expect(Number((await afterCredit.json() as Array<{id:string;saldoDevedor:number|string}>).find(c=>c.id===clienteQa!.id)?.saldoDevedor)).toBe(0);

  // Delivery now requires an assigned employee, delivery lifecycle and explicit settlement.
  const headers = {'x-tenant': SLUG, Authorization: 'Bearer '+tokenAnterior};
  const driverResponse=await request.post(API+'/funcionarios',{headers,data:{nome:'Entregador QA Browser',cpf:'55566677788',cargo:'ENTREGADOR',descontoMaximo:0}});
  expect(driverResponse.status()).toBe(201);
  const driver=(await driverResponse.json() as {id:string}).id;
  await a.goto('/'+SLUG+'/pdv');
  await expect(a.getByRole('heading',{name:'Frente de Caixa'})).toBeVisible();
  await a.getByLabel('Buscar produto ou código de barras').fill('Cerveja Teste Playwright 350ml');
  await a.getByRole('button',{name:'Adicionar unidade de Cerveja Teste Playwright 350ml'}).click();
  await a.getByLabel('Tipo de entrega').selectOption('DELIVERY');
  await a.getByLabel('Taxa de entrega').fill('3,00');
  await a.getByLabel('Endereço',{exact:true}).fill('Rua teste 123');
  await a.getByRole('button',{name:'Receber venda'}).click();
  await a.getByRole('dialog',{name:'Recebimento da venda'}).getByRole('button',{name:'PIX',exact:true}).click();
  await a.getByRole('button',{name:'Confirmar venda'}).click();
  await expect(a.getByText(/Venda #.*registrada com sucesso/)).toBeVisible();
  await a.getByRole('button',{name:'Iniciar nova venda'}).click();
  await a.goto('/'+SLUG+'/delivery');
  await expect(a.getByRole('heading', {name:'Entregas e Delivery'})).toBeVisible();
  const deliveryRow=a.getByRole('row').filter({hasText:'Rua teste 123'});
  await deliveryRow.getByRole('button',{name:'Separando',exact:true}).click();
  await a.getByRole('button',{name:'Confirmar situação'}).click();
  await deliveryRow.getByRole('button',{name:'Em rota',exact:true}).click();
  await a.getByRole('dialog').getByLabel('Entregador').selectOption(driver);
  await a.getByRole('button',{name:'Confirmar situação'}).click();
  await deliveryRow.getByRole('button',{name:'Entregue',exact:true}).click();
  await a.getByRole('button',{name:'Confirmar situação'}).click();
  await a.getByRole('button',{name:'Acertos financeiros'}).click();
  await deliveryRow.getByRole('button',{name:'Acertar',exact:true}).click();
  const settlement=a.getByRole('dialog',{name:'Conferência de acerto'});
  await settlement.getByLabel('Dinheiro físico conferido (R$)').fill('0,00');
  await settlement.getByLabel(/Conferi dinheiro/).check();
  await settlement.getByRole('button',{name:'Confirmar acerto'}).click();
  await expect(a.getByText('Acerto confirmado.',{exact:true})).toBeVisible();
  const deliveries = await request.get(API+'/vendas/delivery',{headers});
  expect(deliveries.status()).toBe(200);
  expect((await deliveries.json() as {vendas:Array<{enderecoEntrega:string;statusAcerto:string}>}).vendas.find(v=>v.enderecoEntrega==='Rua teste 123')?.statusAcerto).toBe('CONCLUIDO');

  await a.goto('/'+SLUG+'/financeiro');
  await expect(a.getByRole('heading', { name: 'Gestão Financeira' })).toBeVisible();
  await expect(a.getByRole('region',{name:'Resumo financeiro'})).toBeVisible();
  await a.getByRole('button',{name:'Contas a pagar',exact:true}).click();
  await a.getByRole('button', { name: 'Novo lançamento' }).click();
  const fin = a.getByRole('dialog');
  await fin.getByLabel('Descrição',{exact:true}).fill('Conta financeira QA Playwright');
  await fin.getByLabel('Classificação').selectOption({index:1});
  await fin.getByLabel('Valor total').fill('89,90');
  await fin.getByLabel('Primeiro vencimento').fill('2027-03-01');
  await fin.getByRole('button', { name: 'Confirmar',exact:true }).click();
  await expect(a.getByText('Operação registrada com sucesso.',{exact:true})).toBeVisible();
  await expect(a.locator('table').getByText('Conta financeira QA Playwright')).toBeVisible();

  // Dashboard period controls must change real historical sales without changing current cash.
  await a.goto('/'+SLUG+'/dashboard');
  await expect(a.getByRole('heading',{name:'Visão Geral',exact:true})).toBeVisible();
  await expect(a.locator('.bf-shell-header')).toHaveCount(0);
  await expect(a.getByRole('button',{name:'Meu perfil',exact:true})).toHaveCount(0);
  const periodControl=a.getByRole('button',{name:'Período',exact:true});
  const todayButton=a.getByRole('button',{name:'Hoje',exact:true});
  const weekButton=a.getByRole('button',{name:'7 dias',exact:true});
  const monthButton=a.getByRole('button',{name:'Este mês',exact:true});
  const rangeForm=a.getByRole('form',{name:'Período personalizado'});
  await todayButton.click();
  await expect(todayButton).toHaveAttribute('aria-pressed','true');
  const salesKpi=a.locator('.bf-p-kpi').filter({hasText:'Vendas realizadas'}).locator('.bf-p-kpi-value b');
  await expect.poll(async()=>Number(await salesKpi.textContent())).toBeGreaterThan(0);
  const todayCount=await salesKpi.textContent();
  await weekButton.click();
  await expect(weekButton).toHaveAttribute('aria-pressed','true');
  await expect(a).toHaveURL(/periodo=7dias/);
  await monthButton.click();
  await expect(monthButton).toHaveAttribute('aria-pressed','true');
  await expect(a).toHaveURL(/periodo=mes/);
  await periodControl.click();
  await expect(rangeForm).toBeVisible();
  await expect(rangeForm.getByRole('group',{name:'Calendário: Data inicial',exact:true})).toBeVisible();
  await expect(rangeForm.getByRole('group',{name:'Calendário: Data final',exact:true})).toBeVisible();
  await expect(rangeForm.locator('input[type="date"]')).toHaveCount(0);
  for(const label of ['Data inicial','Data final']){
    const field=rangeForm.getByLabel(label,{exact:true});
    await expect(field).toHaveAttribute('type','text');
    const icon=field.locator('..').locator('svg');
    await expect(icon).toHaveAttribute('aria-hidden','true');
    await expect(icon).toHaveCSS('pointer-events','none');
  }
  await rangeForm.getByRole('button',{name:'Mês anterior — Data inicial'}).click();
  await rangeForm.getByRole('button',{name:'Cancelar',exact:true}).click();
  await expect(rangeForm).toHaveCount(0);
  await expect(monthButton).toHaveAttribute('aria-pressed','true');
  await periodControl.click();
  await rangeForm.getByLabel('Data inicial',{exact:true}).fill('01/01/2020');
  await rangeForm.getByLabel('Data final',{exact:true}).fill('31/03/2020');
  await rangeForm.getByRole('button',{name:'Data inicial: 02/01/2020',exact:true}).click();
  await expect(rangeForm.getByLabel('Data inicial',{exact:true})).toHaveValue('02/01/2020');
  await rangeForm.getByLabel('Data final',{exact:true}).fill('31/12/2019');
  await expect(rangeForm.getByRole('button',{name:'Aplicar período'})).toBeDisabled();
  await rangeForm.getByLabel('Data final',{exact:true}).fill('31/03/2020');
  await rangeForm.getByRole('button',{name:'Aplicar período'}).click();
  await expect(rangeForm).toHaveCount(0);
  await expect(salesKpi).toHaveText('0');
  await expect(a.getByText('Caixa aberto',{exact:true})).toBeVisible();
  await expect(a.locator('.bf-p-date-menu strong')).toHaveText('02/01/2020 – 31/03/2020');
  await expect(monthButton).toHaveAttribute('aria-pressed','false');
  await a.reload();
  await expect(a.locator('.bf-p-date-menu strong')).toHaveText('02/01/2020 – 31/03/2020');
  await periodControl.click();
  await expect(rangeForm.getByLabel('Data inicial',{exact:true})).toHaveValue('02/01/2020');
  await expect(rangeForm.getByLabel('Data final',{exact:true})).toHaveValue('31/03/2020');
  await a.keyboard.press('Escape');
  await expect(rangeForm).toHaveCount(0);
  await todayButton.click();
  await expect(todayButton).toHaveAttribute('aria-pressed','true');
  await expect(salesKpi).toHaveText(todayCount!);
  await a.getByRole('button',{name:/^Notificações:/}).click();
  await expect(a.getByRole('region',{name:'Central de notificações'})).toBeVisible();
  await a.getByRole('region',{name:'Central de notificações'}).getByRole('button',{name:'Fechar',exact:true}).click();

  // Stage 27: central catalogue is administered in a separate authenticated browser.
  const catalogContext=await browser.newContext({viewport:{width:1440,height:900}});
  await catalogContext.addInitScript(token=>localStorage.setItem('@Bebfy:saasToken',token),platformToken);
  const cp=await catalogContext.newPage();
  const makeGtin=(base:string)=>base+String((10-base.split('').reverse().reduce((sum,n,i)=>sum+Number(n)*(i%2?1:3),0)%10)%10);
  const baseGtin=makeGtin('789000002701'),packGtin=makeGtin('789000002702'),suggestGtin=makeGtin('789000002703');
  const fillBebida=async(d:import('@playwright/test').Locator,nome:string,gtin:string)=>{
    for(const [label,value] of [['Nome',nome],['Marca','Marca QA Browser'],['Fabricante','Fabricante QA Browser'],['Categoria','Bebidas QA Browser'],['Volume (ml)','350'],['GTIN da unidade',gtin]]){
      await d.getByLabel(label,{exact:true}).fill(value);
    }
  };
  await cp.goto('/SaaS/painel');
  await cp.getByRole('button',{name:'Catálogo de Bebidas',exact:true}).click();
  await expect(cp.getByRole('heading',{name:'Catálogo de Bebidas Bebfy'})).toBeVisible();
  await cp.getByRole('button',{name:'Nova bebida',exact:true}).click();
  const editor=cp.getByRole('dialog',{name:'Nova bebida',exact:true});
  await fillBebida(editor,'Bebida Catálogo QA Browser',baseGtin);
  await editor.getByRole('button',{name:'Adicionar embalagem',exact:true}).click();
  await editor.getByLabel('nome embalagem 1',{exact:true}).fill('Caixa Catálogo QA');
  await editor.getByLabel('codigo embalagem 1',{exact:true}).fill(packGtin);
  await editor.getByLabel('fator embalagem 1',{exact:true}).fill('12');
  await editor.getByRole('button',{name:'Salvar bebida',exact:true}).click();
  await expect(cp.getByText('Catálogo atualizado.',{exact:true})).toBeVisible();
  await expect(cp.getByRole('row').filter({hasText:'Bebida Catálogo QA Browser'})).toBeVisible();

  await a.goto('/'+SLUG+'/produtos');
  await a.getByRole('button',{name:'Buscar no catálogo Bebfy',exact:true}).click();
  const catalog=a.getByRole('dialog',{name:'Buscar no catálogo Bebfy',exact:true});
  await catalog.getByLabel('Buscar no catálogo',{exact:true}).fill(packGtin);
  await catalog.getByRole('button',{name:'Pesquisar',exact:true}).click();
  const row=catalog.getByRole('row').filter({hasText:'Bebida Catálogo QA Browser'});
  await row.getByRole('button',{name:'Adicionar',exact:true}).click();
  const imp=a.getByRole('dialog',{name:'Adicionar ao meu catálogo',exact:true});
  await imp.getByLabel('Preço de custo',{exact:true}).fill('3.50');
  await imp.getByLabel('Preço de varejo',{exact:true}).fill('5.75');
  await imp.getByLabel('Estoque inicial (un.)',{exact:true}).fill('24');
  await imp.getByLabel('Estoque mínimo',{exact:true}).fill('4');
  await imp.getByRole('checkbox',{name:'Caixa Catálogo QA · 12 un.'}).check();
  await imp.getByLabel('Preço da embalagem',{exact:true}).fill('60');
  await imp.getByRole('button',{name:'Importar produto',exact:true}).click();
  await expect(catalog.getByText('Produto importado.',{exact:true})).toBeVisible();
  await expect(row.getByText('Já importada',{exact:true})).toBeVisible();
  await expect(row.getByRole('button',{name:'Adicionar',exact:true})).toBeDisabled();
  const importedResponse=await request.get(API+'/produtos',{headers});
  expect(importedResponse.status()).toBe(200);
  const imported=(await importedResponse.json()).find((p:any)=>p.codigoBarras===baseGtin);
  expect(imported).toMatchObject({nome:'Bebida Catálogo QA Browser',estoqueAtual:24,estoqueMinimo:4});
  expect(Number(imported.precoCusto)).toBe(3.5);
  expect(Number(imported.precoVendaVarejo)).toBe(5.75);
  expect(imported.embalagens).toEqual(expect.arrayContaining([expect.objectContaining({codigoBarras:packGtin,fatorConversao:12})]));
  expect(Number(imported.embalagens.find((e:any)=>e.codigoBarras===packGtin).precoVenda)).toBe(60);

  await catalog.getByRole('button',{name:'Sugerir bebida',exact:true}).click();
  const suggest=a.getByRole('dialog',{name:'Sugerir bebida',exact:true});
  await fillBebida(suggest,'Sugestão Catálogo QA Browser',suggestGtin);
  await suggest.getByRole('button',{name:'Enviar sugestão',exact:true}).click();
  await expect(catalog.getByText('Sugestão enviada para revisão.',{exact:true})).toBeVisible();
  await catalog.getByRole('button',{name:'Minhas sugestões',exact:true}).click();
  await expect(catalog.getByRole('row').filter({hasText:'Sugestão Catálogo QA Browser'}).getByText('PENDENTE',{exact:true})).toBeVisible();
  await cp.getByRole('button',{name:'Sugestões',exact:true}).click();
  const suggestionRow=cp.getByRole('row').filter({hasText:'Sugestão Catálogo QA Browser'});
  await suggestionRow.getByRole('button',{name:'Revisar',exact:true}).click();
  const review=cp.getByRole('dialog',{name:'Revisar sugestão',exact:true});
  await expect(review.getByLabel('GTIN da unidade',{exact:true})).toHaveValue(suggestGtin);
  await review.getByRole('button',{name:'Aprovar e publicar',exact:true}).click();
  await expect(suggestionRow.getByText('APROVADA',{exact:true})).toBeVisible();
  await catalog.getByRole('button',{name:'Bebidas',exact:true}).click();
  await catalog.getByLabel('Buscar no catálogo',{exact:true}).fill(suggestGtin);
  await catalog.getByRole('button',{name:'Pesquisar',exact:true}).click();
  await expect(catalog.getByRole('row').filter({hasText:'Sugestão Catálogo QA Browser'})).toBeVisible();
  await testInfo.attach('catalogo-cliente-desktop',{body:await a.screenshot(),contentType:'image/png'});
  await testInfo.attach('catalogo-admin-desktop',{body:await cp.screenshot(),contentType:'image/png'});
  await catalog.getByRole('button',{name:'Fechar janela',exact:true}).click();
  await catalogContext.close();

  // A second session cannot silently evict the first.
  const contextB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const b = await contextB.newPage();
  await entrar(b, SENHA_ROTACIONADA);
  await expect(b.getByRole('dialog', { name: /já está conectado/i })).toBeVisible();
  await b.getByRole('button', { name: 'Cancelar', exact: true }).click();
  const aindaValida = await request.get(API + '/auth/perfil', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer ' + tokenAnterior },
  });
  expect(aindaValida.status()).toBe(200);
  await expect(b.getByLabel('Senha de acesso', {exact: true})).toHaveValue('');
  await b.getByLabel('Senha de acesso', {exact: true}).fill(SENHA_ROTACIONADA);
  await b.getByRole('button', { name: 'Entrar no sistema' }).click();
  await expect(b.getByRole('dialog', { name: /já está conectado/i })).toBeVisible();
  await b.getByRole('button', { name: 'Continuar e desconectar' }).click();
  await expect(b).toHaveURL(new RegExp('/'+SLUG+'/dashboard'));
  const revogada = await request.get(API + '/auth/perfil', {
    headers: { 'x-tenant': SLUG, Authorization: 'Bearer ' + tokenAnterior },
  });
  expect(revogada.status()).toBe(401);
  // Tenant credentials never grant access to the independent platform administration.
  await b.goto('/SaaS/painel');
  await expect(b).toHaveURL(/\/SaaS\/admin/);
  await expect(b.getByRole('heading', { name: 'Administração SaaS' })).toBeVisible();
  const ordinaryTenantToken = await b.evaluate(() => localStorage.getItem('@Bebfy:token'));
  const platformDenied = await request.get(API + '/saas/admin/empresas', {
    headers: { Authorization: 'Bearer ' + ordinaryTenantToken },
  });
  expect(platformDenied.status()).toBe(401);

  // A token belonging to bebfybdteste cannot render another tenant's dashboard.
  await b.goto('/outra-loja/dashboard');
  await expect(b).toHaveURL(/outra-loja/);
  await expect(b.getByRole('heading', { name: 'Visão geral' })).toHaveCount(0);

  await contextA.close();
  await contextB.close();
});

test('interface em celular: login, navegação, consulta de produtos e PDV', async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Jornada mobile executada após a ativação desktop.');
  test.setTimeout(240_000);
  await entrar(page, SENHA_ROTACIONADA);
  const modal = page.getByRole('dialog', { name: /já está conectado/i });
  await expect(modal).toBeVisible();
  await page.getByRole('button', { name: 'Continuar e desconectar' }).click();
  await expect(page).toHaveURL(new RegExp('/'+SLUG+'/dashboard'));
  await page.getByRole('button', { name: 'Abrir navegação' }).click();
  await page.getByRole('link', { name: /Produtos/i }).first().click();
  await expect(page.getByRole('heading', { name: 'Produtos' })).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Caminho da tela'}).locator('[aria-current="page"]')).toHaveText('Produtos');
  await expect(page.locator('.bf-shell-header')).toHaveCount(0);
  await expect(page.getByRole('button',{name:/^Notificações:/})).toHaveCount(0);
  await page.getByRole('button',{name:'Buscar no catálogo Bebfy',exact:true}).click();
  const mobileCatalog=page.getByRole('dialog',{name:'Buscar no catálogo Bebfy',exact:true});
  await mobileCatalog.getByLabel('Buscar no catálogo',{exact:true}).fill('Bebida Catálogo QA Browser');
  await mobileCatalog.getByRole('button',{name:'Pesquisar',exact:true}).click();
  await expect(mobileCatalog.getByRole('row').filter({hasText:'Bebida Catálogo QA Browser'}).getByText('Já importada',{exact:true})).toBeVisible();
  const catalogWidth=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
  expect(catalogWidth.scroll).toBeLessThanOrEqual(catalogWidth.viewport+4);
  await testInfo.attach('catalogo-cliente-mobile',{body:await page.screenshot(),contentType:'image/png'});
  await mobileCatalog.getByRole('button',{name:'Fechar janela',exact:true}).click();
  await page.getByRole('button', { name: 'Abrir navegação' }).click();
  await page.getByRole('link', { name: /Frente de caixa/i }).click();
  await expect(page.getByRole('heading', { name: 'Frente de Caixa' })).toBeVisible();
  // UI must remain usable on narrow screens without the entire page overflowing.
  const width = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  expect(width.scroll).toBeLessThanOrEqual(width.viewport + 4);

  // Stage 24 runs after the operational journey, using the same disposable CI
  // database. Terms publication is intentionally last because it gates all tenants.
  const db = new URL(process.env.DATABASE_URL || 'postgresql://invalid/invalid');
  expect(process.env.CI).toBe('true');
  expect(API).toBe('http://localhost:3000');
  expect(db.hostname).toBe('localhost');
  expect(db.pathname).toBe('/bebfy_test');
  expect(db.username).toBe('bebfy_test');
  expect(process.env.NODE_ENV).not.toBe('production');
  const token = await page.evaluate(()=>localStorage.getItem('@Bebfy:token'));
  expect(token).toBeTruthy();
  const headers = {'x-tenant':SLUG,Authorization:'Bearer '+token};
  const adminLogin = await request.post(API+'/saas/auth/login',{data:{codigo:Number(process.env.E2E_SAAS_CODE),senha:process.env.E2E_SAAS_PASSWORD}});
  expect(adminLogin.status()).toBe(200);
  const admin = {Authorization:'Bearer '+(await adminLogin.json()).access_token};
  const get = async (path:string,h=headers) => {
    const r = await request.get(API+path,{headers:h});
    expect(r.status(), 'GET '+path).toBe(200);
    return r.json();
  };
  const post = async (path:string,data:unknown,h:Record<string,string>=admin,status=201) => {
    const r = await request.post(API+path,{headers:h,data});
    expect(r.status(), 'POST '+path).toBe(status);
    return r.json();
  };
  const patch = async (path:string,data:unknown,h:Record<string,string>=admin,status=200) => {
    const r = await request.patch(API+path,{headers:h,data});
    expect(r.status(), 'PATCH '+path).toBe(status);
    return r.json();
  };
  const companies = await get('/saas/admin/empresas',admin as typeof headers);
  const main = companies.find((e:{slug:string})=>e.slug===SLUG);
  expect(main).toBeTruthy();
  const plans = await get('/saas/admin/planos',admin as typeof headers);
  const plan = plans.find((p:{nome:string})=>p.nome==='Bebfy Teste');
  expect(plan).toBeTruthy();
  const otherSlug = 'qa-etapa24';
  const otherLoginHeaders = {'x-tenant':otherSlug};
  const other = (await post('/saas/admin/empresas',{
    nome:'Distribuidora isolada QA 24',documento:'98765432000198',
    subdominio:otherSlug,email:'etapa24@bebfy.invalid',telefone:'62999999999',
    planoId:plan.id,nomeResponsavel:'Responsável QA 24',cpfResponsavel:'12345678909',
    senhaInicial:SENHA_ROTACIONADA
  })).empresa;
  const companyPath = '/saas/admin/empresas/'+other.id;
  expect(other.status).toBe('EM_TESTE');
  expect(new Date(other.testeAte).getTime()).toBeGreaterThan(Date.now()+13*86400000);
  const first = await post('/auth/login',{login:'1',senha:SENHA_ROTACIONADA},otherLoginHeaders,200);
  expect(first.trocaSenhaObrigatoria).toBe(true);
  const otherPassword = SENHA_ROTACIONADA+'-QA24';
  const activation = await post('/auth/primeiro-acesso/alterar-senha',{
    tokenTroca:first.tokenTroca,senhaAtual:SENHA_ROTACIONADA,novaSenha:otherPassword,
    confirmarNovaSenha:otherPassword
  },otherLoginHeaders,200);
  expect(activation.access_token).toBeTruthy();
  const otherHeaders = {...otherLoginHeaders,Authorization:'Bearer '+activation.access_token};

  await test.step('24.2 checklist real, progresso e empresa nova',async()=>{
    const completed = await get('/experiencia/checklist');
    const fresh = await get('/experiencia/checklist',otherHeaders);
    for(const route of ['produtos','clientes','funcionarios','caixas','pdv']){
      expect(completed.itens.find((i:{rota:string})=>i.rota===route)?.concluido,route).toBe(true);
      expect(fresh.itens.find((i:{rota:string})=>i.rota===route)?.concluido,route).toBe(false);
    }
    expect(completed.percentual).toBeGreaterThan(fresh.percentual);
    expect(completed.percentual).toBe(Math.round(100*completed.itens.filter((i:{concluido:boolean})=>i.concluido).length/completed.itens.length));
    await page.goto('/'+SLUG+'/ajuda');
    await expect(page.getByRole('heading',{name:'Configuração inicial',exact:true})).toBeVisible();
    await expect(page.getByText(completed.percentual+'% concluído',{exact:true})).toBeVisible();
  });

  await test.step('24.5 e 24.1 publicar avisos, isolamento, sino, leitura e histórico',async()=>{
    const notice = await post('/saas/admin/avisos',{titulo:'Manutenção QA 24',mensagem:'Comunicado exclusivo do ambiente de homologação.',categoria:'MANUTENCAO',empresaId:main.id});
    const global = await post('/saas/admin/avisos',{titulo:'Novidade QA 24',mensagem:'Comunicado geral de homologação.',categoria:'NOVIDADE',empresaId:null});
    const future = await post('/saas/admin/avisos',{titulo:'Atualização futura QA 24',mensagem:'Ainda não deve aparecer.',categoria:'ATUALIZACAO',empresaId:null,inicioEm:new Date(Date.now()+86400000).toISOString()});
    const list = await get('/saas/admin/avisos',admin as typeof headers);
    expect(list.itens.map((i:{id:string})=>i.id)).toEqual(expect.arrayContaining([notice.id,global.id,future.id]));
    const mainNotices = await get('/experiencia/notificacoes');
    const otherNotices = await get('/experiencia/notificacoes',otherHeaders);
    const noticeKey = 'aviso:'+notice.id;
    expect(mainNotices.find((i:{id:string})=>i.id===noticeKey)?.lida).toBe(false);
    expect(mainNotices.some((i:{id:string})=>i.id==='aviso:'+future.id)).toBe(false);
    expect(otherNotices.some((i:{id:string})=>i.id===noticeKey)).toBe(false);
    expect(otherNotices.some((i:{id:string})=>i.id==='aviso:'+global.id)).toBe(true);
    // The notification center now lives exclusively on the tenant dashboard.
    await expect(page.getByRole('button',{name:/^Notificações:/})).toHaveCount(0);
    await page.goto('/'+SLUG+'/dashboard');
    await expect(page.getByRole('heading',{name:'Visão Geral',exact:true})).toBeVisible();
    await page.getByRole('button',{name:/^Notificações:/}).click();
    const center = page.getByRole('region',{name:'Central de notificações'});
    const article = center.getByRole('article').filter({hasText:'Manutenção QA 24'});
    await expect(article.getByText('Manutenção QA 24',{exact:true})).toBeVisible();
    await article.getByRole('button',{name:'Marcar como lida',exact:true}).click();
    await expect(article.getByText('Comunicados · Lida',{exact:true})).toBeVisible();
    expect((await get('/experiencia/notificacoes')).find((i:{id:string})=>i.id===noticeKey)?.lida).toBe(true);
    const history = await get('/experiencia/notificacoes/historico');
    expect(history.find((i:{chave:string})=>i.chave===noticeKey)?.lidaEm).toBeTruthy();
    await patch('/saas/admin/avisos/'+notice.id+'/desativar',{});
    expect((await get('/experiencia/notificacoes')).some((i:{id:string})=>i.id===noticeKey)).toBe(false);
    const historyResponsePromise=page.waitForResponse(r=>new URL(r.url()).pathname==='/experiencia/notificacoes/historico'&&r.request().method()==='GET');
    await center.getByRole('button',{name:'Histórico recente',exact:true}).click();
    const historyResponse=await historyResponsePromise;
    expect(historyResponse.status(),'HTTP do histórico na interface').toBe(200);
    const browserHistory=await historyResponse.json() as Array<{chave:string;titulo:string;lidaEm:string|null}>;
    expect(browserHistory.find(i=>i.chave===noticeKey)?.lidaEm).toBeTruthy();
    await expect(center.getByText('Manutenção QA 24',{exact:true})).toBeVisible();
    await expect(center.getByRole('article').filter({hasText:'Manutenção QA 24'}).getByText('Comunicados · Lida',{exact:true})).toBeVisible();
    await center.getByRole('button',{name:'Fechar',exact:true}).click();
    expect((await get('/experiencia/notificacoes/historico',otherHeaders)).some((i:{chave:string})=>i.chave===noticeKey)).toBe(false);
    const invalid = await request.post(API+'/experiencia/notificacoes/ler',{headers,data:{ids:['invalido']}});
    expect(invalid.status()).toBe(400);
  });

  await test.step('24.3 expiração, bloqueio e prorrogação do teste',async()=>{
    // Advance only the isolated test fixture's expiry in the CI database.
    const {execFileSync}=await import('node:child_process');
    execFileSync(process.execPath,['-e',
      'const {PrismaClient}=require("@prisma/client");const p=new PrismaClient();p.empresa.update({where:{slug:"qa-etapa24"},data:{testeAte:new Date(Date.now()-60000)}}).then(()=>p.$disconnect()).catch(async e=>{await p.$disconnect();throw e;});'
    ],{cwd:'../backend',stdio:'pipe'});
    const expired = await request.get(API+'/auth/perfil',{headers:otherHeaders});
    expect(expired.status()).toBe(401);
    const deniedLogin = await request.post(API+'/auth/login',{headers:otherLoginHeaders,data:{login:'1',senha:otherPassword,assumirSessao:true}});
    expect(deniedLogin.status()).toBe(401);
    const invalid = await request.post(API+companyPath+'/teste',{headers:admin,data:{dias:0,motivo:'Justificativa de teste QA'}});
    expect(invalid.status()).toBe(400);
    const extended = await post(companyPath+'/teste',{dias:7,motivo:'Prorrogação autorizada na homologação'});
    expect(new Date(extended.testeAte).getTime()).toBeGreaterThan(Date.now()+6*86400000);
    expect((await request.get(API+'/auth/perfil',{headers:otherHeaders})).status()).toBe(200);
  });

  await test.step('24.4 assinatura, mudança de plano e cancelamento auditado',async()=>{
    const nextPlan = await post('/saas/admin/planos',{nome:'Plano QA etapa 24',tipo:plan.tipo,precoMensal:99.90,modulosPadrao:plan.modulosPadrao});
    await patch(companyPath+'/plano',{planoId:nextPlan.id});
    await patch(companyPath+'/status',{status:'CANCELADA'},admin,400);
    const reason='Encerramento solicitado durante homologação QA';
    const cancelled = await patch(companyPath+'/status',{status:'CANCELADA',motivo:reason});
    expect(cancelled.status).toBe('CANCELADA');
    // TenantMiddleware deliberately hides unavailable tenants with HTTP 404.
    const blocked = await request.get(API+'/auth/perfil',{headers:otherHeaders});
    expect(blocked.status()).toBe(404);
    expect(await blocked.text()).toMatch(/inativa/i);
    await patch(companyPath+'/status',{status:'ATIVA',motivo:'Reativação para testes'});
    expect((await request.get(API+'/auth/perfil',{headers:otherHeaders})).status()).toBe(200);
    const h = await get(companyPath+'/assinatura/historico',admin as typeof headers);
    expect(h.empresa.plano.id).toBe(nextPlan.id);
    expect(h.itens.map((i:{acao:string})=>i.acao)).toEqual(expect.arrayContaining(['ASSINATURA_CRIADA','ASSINATURA_PLANO_ALTERADO','ASSINATURA_STATUS_ALTERADO','PRORROGACAO_TESTE']));
    expect(h.itens.some((i:{descricao:string;operadorNome:string})=>i.descricao.includes(reason)&&Boolean(i.operadorNome))).toBe(true);
  });

  await test.step('24.7 central de ajuda, pesquisa e guias',async()=>{
    await page.goto('/'+SLUG+'/ajuda');
    await expect(page.getByRole('heading',{name:'Aprenda o básico em minutos.',exact:true})).toBeVisible();
    await page.getByLabel('Filtrar módulo').selectOption('pdv');
    const guides = page.getByRole('region',{name:'Guias por módulo'});
    await guides.getByText('PDV: O que conferir antes de finalizar?',{exact:true}).click();
    await expect(guides.getByText('Confira os itens, quantidades, descontos e pagamentos antes de confirmar a venda.',{exact:true})).toBeVisible();
    await page.getByLabel('Pesquisar ajuda').fill('sem resultado qa 24');
    await expect(guides.getByText('Nenhum guia encontrado.',{exact:true})).toBeVisible();
    await page.getByLabel('Pesquisar ajuda').fill('fiado');
    await expect(page.getByText('Como vender fiado?',{exact:true})).toBeVisible();
  });

  await test.step('24.8 logotipo válido, rejeição, isolamento e comprovante',async()=>{
    const logoPath='/configuracoes/logo-comprovante';
    const base64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=100;c.height=50;const ctx=c.getContext('2d')!;ctx.fillStyle='#114433';ctx.fillRect(0,0,100,50);ctx.fillStyle='#ffffff';ctx.fillText('QA24',10,25);return c.toDataURL('image/jpeg',0.8).split(',')[1];});
    const setLogo=async(data:{base64:string|null;exibir:boolean},status=200)=>{
      const r=await request.put(API+logoPath,{headers,data});expect(r.status()).toBe(status);return r.json();
    };
    await setLogo({base64:null,exibir:true},400);
    await setLogo({base64:'YWJjZGVmZ2g=',exibir:true},400);
    await setLogo({base64,exibir:true});
    expect(await get(logoPath)).toEqual({base64,exibir:true});
    expect(await get(logoPath,otherHeaders)).toEqual({base64:null,exibir:false});
    const sales=await get('/vendas');
    expect(sales.length).toBeGreaterThan(0);
    const receipt='/vendas/'+sales[0].id+'/comprovante';
    expect((await get(receipt)).loja.logoBase64).toBe(base64);
    expect((await request.get(API+receipt,{headers:otherHeaders})).status()).toBe(404);
    // Verify actual browser rendering, not just the API payload.
    await page.goto('/'+SLUG+'/vendas');
    await page.getByRole('button',{name:'Últimos 7 dias',exact:true}).click();
    const receiptButton=page.getByRole('button',{name:'Comprovante da venda '+sales[0].codigoVenda,exact:true});
    await receiptButton.click();
    const receiptDialog=page.getByRole('dialog',{name:'Comprovante comercial não fiscal'});
    const logo=receiptDialog.getByRole('img',{name:'Logotipo da distribuidora',exact:true});
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('src','data:image/jpeg;base64,'+base64);
    await expect.poll(()=>logo.evaluate((image:HTMLImageElement)=>image.naturalWidth)).toBe(100);
    await receiptDialog.getByRole('button',{name:'Fechar',exact:true}).click();
    await setLogo({base64,exibir:false});
    expect((await get(receipt)).loja.logoBase64).toBeUndefined();
    await receiptButton.click();
    await expect(receiptDialog).toBeVisible();
    await expect(receiptDialog.getByRole('img',{name:'Logotipo da distribuidora',exact:true})).toHaveCount(0);
    await receiptDialog.getByRole('button',{name:'Fechar',exact:true}).click();
    await setLogo({base64:null,exibir:false});
    expect(await get(logoPath)).toEqual({base64:null,exibir:false});
  });

  if(process.env.BEBFY_MULTI_DEPOSITOS_ENABLED==='true'){
    await test.step('28: ativação real, operação por depósito, proteção comercial e interface responsiva',async()=>{
      const slug='qa-depositos-28';
      const tenant=(await post('/saas/admin/empresas',{nome:'Distribuidora QA depósitos',documento:'98765432000279',subdominio:slug,email:'depositos28@bebfy.invalid',telefone:'62999999999',planoId:plan.id,nomeResponsavel:'Gestor QA depósitos',cpfResponsavel:'12345678908',senhaInicial:SENHA_ROTACIONADA})).empresa;
      const path='/saas/admin/empresas/'+tenant.id+'/modulos';
      const first=await post('/auth/login',{login:'1',senha:SENHA_ROTACIONADA},{'x-tenant':slug},200);
      const auth=await post('/auth/primeiro-acesso/alterar-senha',{tokenTroca:first.tokenTroca,senhaAtual:SENHA_ROTACIONADA,novaSenha:SENHA_ROTACIONADA+'-28',confirmarNovaSenha:SENHA_ROTACIONADA+'-28'},{'x-tenant':slug},200);
      const h={'x-tenant':slug,Authorization:'Bearer '+auth.access_token};
      const browser=page.context().browser();if(!browser)throw Error('Browser indisponível');
      const ctx=await browser.newContext({viewport:{width:1440,height:900}});
      await ctx.addInitScript(session=>{localStorage.setItem('@Bebfy:token',session.access_token);localStorage.setItem('@Bebfy:user',JSON.stringify(session.usuario));localStorage.setItem('@Bebfy:empresa',JSON.stringify(session.empresa));},auth);
      const qa=await ctx.newPage();
      qa.setDefaultTimeout(15000);qa.setDefaultNavigationTimeout(30000);
      try{
        expect((await request.get(API+'/depositos',{headers:h})).status()).toBe(403);
        await qa.goto('/'+slug+'/depositos');
        await expect(qa.getByRole('heading',{name:'Módulo não disponível'})).toBeVisible();
        await patch(path,{modulo:'MULTI_DEPOSITOS',ativo:true});
        expect((await get('/auth/modulos',h)).modulos.MULTI_DEPOSITOS).toBe(true);
        const principal=(await get('/depositos',h)).find((d:{principal:boolean})=>d.principal);
        expect(principal).toBeTruthy();
        await qa.reload();
        await expect(qa.getByRole('heading',{name:'Gestão de depósitos',exact:true})).toBeVisible();
        await qa.getByRole('button',{name:'Novo depósito'}).click();
        const editor=qa.getByRole('dialog',{name:'Novo depósito'});
        await editor.getByLabel('Código',{exact:true}).fill('AUX28');
        await editor.getByLabel('Nome',{exact:true}).fill('Auxiliar QA 28');
        await editor.getByRole('button',{name:'Salvar depósito'}).click();
        await expect(qa.getByRole('row').filter({hasText:'Auxiliar QA 28'})).toBeVisible();
        const aux=(await get('/depositos',h)).find((d:{codigo:string})=>d.codigo==='AUX28');
        expect(aux).toBeTruthy();
        await patch(path,{modulo:'MULTI_DEPOSITOS',ativo:false},admin,409);
        await patch(path,{modulo:'ESTOQUE_LOTES',ativo:false},admin,409);
        expect((await get('/auth/modulos',h)).modulos.MULTI_DEPOSITOS).toBe(true);
        expect((await request.delete(API+path+'/MULTI_DEPOSITOS',{headers:admin})).status()).toBe(409);
        // Use the actual product form, preserving tenant units and catalog defaults.
        await qa.goto('/'+slug+'/produtos');
        await qa.getByRole('button',{name:'Novo produto',exact:true}).click();
        await qa.locator('#produto-nome').fill('Bebida QA depósito real');
        await qa.getByLabel('Unidade de estoque').selectOption({label:'UN — Unidade'});
        await qa.getByRole('button',{name:'Preços e embalagens',exact:true}).click();
        await qa.locator('#produto-precoVendaVarejo').fill('10,00');
        await qa.getByRole('button',{name:'Estoque e lotes',exact:true}).click();
        await qa.locator('#produto-estoqueAtual').fill('30');
        await qa.getByRole('button',{name:'Salvar produto'}).click();
        await expect(qa.getByText('Produto salvo com sucesso.')).toBeVisible();
        const produto=(await get('/produtos',h)).find((p:{nome:string})=>p.nome==='Bebida QA depósito real');
        expect(produto.estoqueAtual).toBe(30);
        await qa.goto('/'+slug+'/depositos');
        await qa.getByRole('button',{name:'Transferências',exact:true}).click();
        await qa.getByRole('button',{name:'Nova transferência',exact:true}).click();
        const form=qa.getByRole('dialog',{name:'Nova transferência'});
        await expect(form.getByRole('combobox',{name:'Origem',exact:true})).toBeVisible();
        await form.getByRole('combobox',{name:'Origem',exact:true}).selectOption(principal.id);
        await form.getByRole('combobox',{name:'Destino',exact:true}).selectOption(aux.id);
        await form.getByLabel('Buscar produto ou código de barras').fill('Bebida QA depósito real');
        await form.getByRole('button',{name:/Bebida QA depósito real/}).click();
        await form.getByLabel('Quantidade Bebida QA depósito real').fill('10');
        await form.getByRole('button',{name:'Solicitar transferência'}).click();
        await expect(qa.getByRole('row').filter({hasText:'Solicitada'})).toBeVisible();
        await qa.getByRole('button',{name:'Consultar',exact:true}).click();
        const dialog=qa.getByRole('dialog',{name:'Detalhes da transferência'});
        for(const [acao,situacao] of [['Aprovar','Aprovada'],['Separar','Separada'],['Despachar','Em trânsito']]){
          await dialog.getByRole('button',{name:acao,exact:true}).click();
          await dialog.getByRole('button',{name:'Confirmar '+acao.toLowerCase(),exact:true}).click();
          await expect(dialog.getByText(new RegExp('^'+situacao+' ·'))).toBeVisible();
        }
        await dialog.getByRole('button',{name:'Receber',exact:true}).click();
        await dialog.getByLabel('Receber Bebida QA depósito real').fill('4');
        await dialog.getByRole('button',{name:'Confirmar receber',exact:true}).click();
        await expect(dialog.getByText(/^Recebimento parcial ·/)).toBeVisible();
        expect((await get('/depositos/resumo',h)).emTransito).toBe(6);
        await dialog.getByRole('button',{name:'Receber',exact:true}).click();
        await dialog.getByRole('button',{name:'Confirmar receber',exact:true}).click();
        await expect(dialog.getByText(/^Recebida ·/)).toBeVisible();
        await dialog.getByRole('button',{name:'Fechar janela'}).click();
        await qa.getByRole('button',{name:'Posição de estoque',exact:true}).click();
        await qa.getByLabel('Filtrar depósito').selectOption(aux.id);
        await expect(qa.getByRole('row').filter({hasText:produto.nome})).toContainText('10');
        await expect(qa.getByRole('button',{name:'Imprimir relatório'})).toBeEnabled();
        expect((await get('/depositos/resumo',h)).fisico).toBe(30);
        expect((await get('/depositos/resumo',h)).emTransito).toBe(0);
        await testInfo.attach('depositos-real-desktop',{body:await qa.screenshot(),contentType:'image/png'});
        await qa.setViewportSize({width:393,height:851});
        const width=await qa.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
        expect(width.scroll).toBeLessThanOrEqual(width.viewport+4);
        await testInfo.attach('depositos-real-mobile',{body:await qa.screenshot(),contentType:'image/png'});
        await qa.goto('/'+slug+'/pdv');
        await expect(qa.getByRole('heading',{name:'Frente de Caixa'})).toBeVisible();
        await qa.getByRole('combobox',{name:'Depósito da operação',exact:true}).selectOption(aux.id);
        await qa.getByRole('button',{name:'Abrir meu caixa'}).click();
        await expect(qa.getByText('Caixa aberto.',{exact:true})).toBeVisible();
        await expect(qa.getByText(/Auxiliar QA 28/)).toBeVisible();
        const caixa=(await get('/caixa',h)).find((c:{status:string})=>c.status==='ABERTO');
        expect(caixa.depositoId).toBe(aux.id);
        expect((await get('/depositos/posicao-venda/'+caixa.id,h)).saldos).toContainEqual({produtoId:produto.id,disponivel:10});
        expect((await request.get(API+'/depositos/posicao-venda/'+caixa.id,{headers})).status()).toBeGreaterThanOrEqual(400);
        await qa.goto('/'+slug+'/depositos');await qa.getByRole('button',{name:'Posição de estoque',exact:true}).click();await qa.getByLabel('Filtrar depósito').selectOption(aux.id);
        await qa.getByRole('row').filter({hasText:produto.nome}).getByRole('button',{name:'Gerenciar estoque'}).click();
        const avancado=qa.getByRole('dialog',{name:'Estoque avançado'});await avancado.getByLabel('Quantidade',{exact:true}).fill('3');await avancado.getByLabel('Justificativa').fill('QA avaria física');await avancado.getByRole('button',{name:'Registrar classificação'}).click();await expect(avancado.getByText('Operação registrada com sucesso.')).toBeVisible();
        expect((await get('/depositos/posicao-venda/'+caixa.id,h)).saldos).toContainEqual({produtoId:produto.id,disponivel:7});
        await avancado.getByLabel('Estado atual').selectOption('AVARIA');await avancado.getByLabel('Novo estado').selectOption('QUARENTENA');await avancado.getByLabel('Quantidade',{exact:true}).fill('2');await avancado.getByLabel('Justificativa').fill('QA inspeção');await avancado.getByRole('button',{name:'Registrar classificação'}).click();await expect(avancado.getByText('Operação registrada com sucesso.')).toBeVisible();
        await avancado.getByRole('button',{name:'Limites de estoque'}).click();await avancado.getByLabel('Estoque mínimo').fill('8');await avancado.getByLabel('Estoque máximo').fill('30');await avancado.getByRole('button',{name:'Salvar limites'}).click();await expect(avancado.getByText('Operação registrada com sucesso.')).toBeVisible();
        await avancado.getByRole('button',{name:'Rastreabilidade'}).click();await expect(avancado.getByText('Classificações e limites')).toBeVisible();
        await avancado.getByRole('button',{name:'Fechar janela'}).click();
        const pos=await get('/depositos/posicao-ajuste/'+aux.id+'/'+produto.id,h);expect(pos).toMatchObject({quantidade:10,avariada:1,quarentena:2,disponivel:7,minimo:8,maximo:30});
        // UX01 uses the existing stock position rules and exact product scope.
        const saldosFicha=await get('/depositos/saldos?produtoId='+produto.id,h);
        expect(saldosFicha.total).toBe(2);
        expect(saldosFicha.itens.every((s:any)=>s.produtoId===produto.id)).toBe(true);
        expect(saldosFicha.itens.find((s:any)=>s.depositoId===aux.id)).toMatchObject({quantidade:10,reservada:0,avariada:1,quarentena:2,disponivelVenda:7});
        expect((await request.get(API+'/depositos/saldos?produtoId=abc',{headers:h})).status()).toBe(400);
        await qa.goto('/'+slug+'/produtos');
        await qa.getByRole('textbox',{name:'Buscar produtos'}).fill(produto.nome);
        await qa.getByRole('button',{name:'Abrir '+produto.nome,exact:true}).click();
        await qa.getByRole('button',{name:'Estoque e lotes',exact:true}).click();
        const tabelaDepositos=qa.getByRole('table',{name:'Saldos do produto por depósito'});
        const linhaAux=tabelaDepositos.getByRole('row').filter({hasText:'Auxiliar QA 28'});
        await expect(linhaAux.getByRole('cell')).toHaveText(['Auxiliar QA 28','10','0','1','2','0','7']);
        await expect(tabelaDepositos.locator('tbody tr')).toHaveCount(2);
        const larguraProduto=await qa.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
        expect(larguraProduto.scroll).toBeLessThanOrEqual(larguraProduto.viewport+4);

        await post('/estoque-avancado/classificar',{depositoId:aux.id,produtoId:produto.id,origem:'AVARIA',destino:'BAIXA',quantidade:1,motivo:'QA descarte'},h);
        expect(await get('/depositos/posicao-ajuste/'+aux.id+'/'+produto.id,h)).toMatchObject({quantidade:9,avariada:0,quarentena:2,disponivel:7});
        const inv=await post('/inventarios-estoque',{depositoId:aux.id,produtoIds:[produto.id]},h);expect(inv.rotativo).toBe(true);expect(inv.itens).toHaveLength(1);await post('/inventarios-estoque/'+inv.id+'/cancelar',{revisao:inv.revisao,motivo:'QA inventário rotativo'},h);
      }finally{await ctx.close().catch(()=>{})}
    });
  }

  await test.step('24.6 termos obrigatórios, versões e aceites independentes',async()=>{
    await page.goto('/'+SLUG+'/ajuda');
    await expect(page.getByRole('heading',{name:'Aprenda o básico em minutos.',exact:true})).toBeVisible();
    const termsPath='/saas/admin/termos';
    const t1=await post(termsPath,{titulo:'Termos QA versão 1',conteudo:'Texto exclusivamente destinado à homologação automatizada em ambiente isolado.'});
    expect((await get('/auth/termos')).pendente).toBe(true);
    expect((await request.get(API+'/produtos',{headers})).status()).toBe(403);
    await page.reload();
    await expect(page.getByRole('heading',{name:t1.titulo,exact:true})).toBeVisible();
    const accept=page.getByRole('button',{name:'Aceitar e continuar',exact:true});
    await expect(accept).toBeDisabled();
    await page.getByRole('checkbox',{name:'Li e aceito esta versão dos termos de utilização.'}).check();
    await accept.click();
    await expect(page.getByRole('heading',{name:'Aprenda o básico em minutos.',exact:true})).toBeVisible();
    expect((await get('/auth/termos')).pendente).toBe(false);
    expect((await get('/auth/termos',otherHeaders)).pendente).toBe(true);
    const history1=await get(termsPath+'/'+t1.id+'/aceites',admin as typeof headers);
    expect(history1.total).toBe(1);
    expect(history1.itens[0].empresaId).toBe(main.id);
    const t2=await post(termsPath,{titulo:'Termos QA versão 2',conteudo:'Nova versão de teste, publicada somente no ambiente descartável de homologação.'});
    expect(t2.id).toBeGreaterThan(t1.id);
    expect((await get('/auth/termos')).pendente).toBe(true);
    const stale=await request.post(API+'/auth/termos/aceite',{headers,data:{versao:t1.id,aceito:true}});
    expect(stale.status()).toBe(409);
    await post('/auth/termos/aceite',{versao:t2.id,aceito:true},headers,200);
    await post('/auth/termos/aceite',{versao:t2.id,aceito:true},headers,200);
    expect((await get(termsPath+'/'+t2.id+'/aceites',admin as typeof headers)).total).toBe(1);
    await post('/auth/termos/aceite',{versao:t2.id,aceito:true},otherHeaders,200);
    const history2=await get(termsPath+'/'+t2.id+'/aceites',admin as typeof headers);
    expect(history2.total).toBe(2);
    expect(history2.itens.map((i:{empresaId:number})=>i.empresaId)).toEqual(expect.arrayContaining([main.id,other.id]));
    expect((await get(termsPath+'/'+t1.id+'/aceites',admin as typeof headers)).total).toBe(1);
    expect((await get('/auth/termos')).pendente).toBe(false);
    expect((await get('/auth/termos',otherHeaders)).pendente).toBe(false);
    expect((await request.get(API+'/produtos',{headers})).status()).toBe(200);
  });
});

// Browser-only fixtures: no administrative actions or writes to a company/database.
test('marca pública corresponde ao endereço e não permanece ao trocar de distribuidora',async({page})=>{
 const base={empresaId:1,nomeFantasia:'Marca QA A',slug:'marca-qa-a',subdominio:'apelido-qa-a',corPrincipal:'#123ABC',corSecundaria:'#FFCC00',tema:'CLARO',logoBase64:null,usarLogoImpressao:false,aparencia:null,ativos:{}};
 await page.route('**/identidade-visual',async route=>{
  const slug=route.request().headers()['x-tenant'];
  const data=slug==='marca-qa-b'?{...base,empresaId:2,slug:'marca-qa-b',subdominio:null,nomeFantasia:'Marca QA B',corPrincipal:'#445566',tema:'ESCURO'}:base;
  await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'x-tenant'},body:JSON.stringify(data)});
 });
 await page.goto('/apelido-qa-a');
 await expect(page.getByRole('heading',{name:'Entrar · Marca QA A',exact:true})).toBeVisible();
 await expect(page.locator('[data-tenant-brand="light"]')).toHaveCount(1);
 await page.goto('/marca-qa-b');
 await expect(page.getByRole('heading',{name:'Entrar · Marca QA B',exact:true})).toBeVisible();
 await expect(page.locator('[data-tenant-brand="dark"]')).toHaveCount(1);
 await expect(page.getByText('Marca QA A',{exact:true})).toHaveCount(0);
 const received=page.waitForResponse(r=>r.url().endsWith('/identidade-visual')&&r.request().method()==='GET');
 await page.goto('/marca-qa-invalida');await received;
 await expect(page.getByRole('heading',{name:'Entrar no Bebfy',exact:true})).toBeVisible();
 await expect(page.locator('[data-tenant-brand]')).toHaveCount(0);
});
