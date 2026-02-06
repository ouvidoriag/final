(() => {
  /**
   * Página: Unidades de Saúde (Unificada)
   * Página única com dropdown para selecionar unidades, agora com filtro por Distrito
   * 
   * Recriada com estrutura otimizada e novos filtros
   */

  // Mapeamento de Distritos
  const DISTRITOS = {
    '1': '1º Distrito - Duque de Caxias (Sede)',
    '2': '2º Distrito - Campos Elíseos',
    '3': '3º Distrito - Imbariê',
    '4': '4º Distrito - Xerém'
  };

  // Lista de unidades enriquecida com Distrito
  const unidadesBase = [
    // 1º Distrito
    { nome: 'Hospital Municipal Doutor Moacyr Rodrigues do Carmo', busca: 'Hospital Moacyr', tipo: 'Hospital', distrito: '1' },
    { nome: 'Hospital do Coração São José', busca: 'Hospital do Coração', tipo: 'Hospital', distrito: '1' },
    { nome: 'UPA Parque Beira Mar', busca: 'UPA Beira Mar', tipo: 'UPA', distrito: '1' },
    { nome: 'UPA Parque Lafaiete', busca: 'UPA Parque Lafaiete', tipo: 'UPA', distrito: '1' },
    { nome: 'Centro Especializado de Reabilitação – CER IV', busca: 'CER IV', tipo: 'Centro Especializado', distrito: '1' },
    { nome: 'Centro Municipal de Saúde de Duque de Caxias', busca: 'Centro Municipal de Saúde', tipo: 'Centro de Saúde', distrito: '1' },
    { nome: 'Policlínica Hospital Municipal Duque de Caxias', busca: 'Hospital Duque', tipo: 'Policlínica', distrito: '1' },
    { nome: 'Hospital do Olho – Júlio Cândido de Brito', busca: 'Hospital do Olho', tipo: 'Hospital Especializado', distrito: '1' },
    { nome: 'Hospital Infantil Ismélia da Silveira', busca: 'Hospital Infantil', tipo: 'Hospital Especializado', distrito: '1' },
    { nome: 'Hospital Veterinário', busca: 'Hospital Veterinário', tipo: 'Hospital Especializado', distrito: '1' },
    { nome: 'CEATA – Centro de Atenção Total ao Adolescente', busca: 'CEATA', tipo: 'Centro Especializado', distrito: '1' },
    { nome: 'CEAPD – Centro de Atenção ao Portador de Deficiência (CER II)', busca: 'CEAPD', tipo: 'Centro Especializado', distrito: '1' },
    { nome: 'Centro de Referência e Atenção Especializada à Saúde da Mulher', busca: 'Centro de Referência Saúde da Mulher', tipo: 'Centro Especializado', distrito: '1' },
    { nome: 'Centro de Fisioterapia Pastor Norival Franco', busca: 'Centro de Fisioterapia', tipo: 'Centro Especializado', distrito: '1' },
    { nome: 'UPA Walter Garcia', busca: 'UPA Walter Garcia', tipo: 'UPA', distrito: '1' },

    // 2º Distrito
    { nome: 'Hospital Municipalizado Adão Pereira Nunes', busca: 'ADÃO', tipo: 'Hospital', distrito: '2' },
    { nome: 'UPA Sarapuí', busca: 'UPA Sarapuí', tipo: 'UPA', distrito: '2' },
    { nome: 'UPH Pilar – José Moreira da Silva', busca: 'UPH Pilar', tipo: 'UPH', distrito: '2' },
    { nome: 'UPH Saracuruna – João Pedro Carletti', busca: 'UPH Saracuruna', tipo: 'UPH', distrito: '2' },
    { nome: 'UPH Campos Elíseos', busca: 'UPH Campos Elíseos', tipo: 'UPH', distrito: '2' },

    // 3º Distrito
    { nome: 'Maternidade Municipal Santa Cruz da Serra', busca: 'Maternidade Santa Cruz', tipo: 'Maternidade', distrito: '3' },
    { nome: 'UPH Imbariê – Dr. Jorge Rodrigues Pereira', busca: 'UPH Imbariê', tipo: 'UPH', distrito: '3' },
    { nome: 'UPH Parque Equitativa', busca: 'UPH Parque Equitativa', tipo: 'UPH', distrito: '3' },
    { nome: 'Hospital Infantil de Parada Angélica Padre Guilherme', busca: 'Hospital Infantil Parada Angélica', tipo: 'Hospital Especializado', distrito: '3' },
    { nome: 'UBS Antonio Granja', busca: 'UBS Antonio Granja', tipo: 'UBS', distrito: '3' },

    // 4º Distrito
    { nome: 'UPH Xerém – José Evangelista de Souza', busca: 'UPH Xerém', tipo: 'UPH', distrito: '4' },
    { nome: 'Fazenda Paraíso', busca: 'Fazenda Paraíso', tipo: 'Centro Especializado', distrito: '4' }
  ];

  let unidadeSelecionada = null;

  async function loadUnidadesSaude() {
    const dataLoader = window.errorHandler?.requireDependency('dataLoader');
    if (!dataLoader) return Promise.resolve();

    if (window.Logger) window.Logger.debug('🏥 loadUnidadesSaude: Iniciando');

    const page = document.getElementById('page-unidades-saude');
    if (!page || page.style.display === 'none') return Promise.resolve();

    window.loadingManager?.show('Carregando análise das unidades...');

    return await window.errorHandler?.safeAsync(async () => {
      // Configurar filtros dinâmicos se necessário
      configurarInterfaceFiltros();

      // Restaurar seleção ou mostrar mensagem inicial
      if (unidadeSelecionada) {
        await carregarDadosUnidade(unidadeSelecionada);
      } else {
        mostrarMensagemSelecao();
      }

      if (window.Logger) window.Logger.success('🏥 loadUnidadesSaude: Concluído');
      window.loadingManager?.hide();

      return { success: true };
    }, 'loadUnidadesSaude', {
      showToUser: true,
      fallback: () => {
        window.loadingManager?.hide();
        return { success: false };
      }
    });
  }

  function configurarInterfaceFiltros() {
    // 1. Tentar encontrar o select na index.html para acoplamento direto
    let selectUnidade = document.getElementById('selectUnidade');

    // Se ele tem o placeholder "Carregando unidades...", vamos populá-lo
    if (selectUnidade && selectUnidade.innerHTML.includes('Carregando unidades...')) {
      popularUnidades('');

      // Adicionar listener
      selectUnidade.addEventListener('change', async (e) => {
        const busca = e.target.value;
        if (busca) {
          const unidade = unidadesBase.find(u => u.busca === busca);
          if (unidade) {
            unidadeSelecionada = unidade;
            await carregarDadosUnidade(unidade);
          }
        }
      });
    }

    // 2. Tentar injetar o filtro de Distrito acima do select se ele ainda não existe
    if (selectUnidade && !document.getElementById('selectDistrito')) {
      const parent = selectUnidade.parentElement;
      if (parent) {
        const distritoDiv = document.createElement('div');
        distritoDiv.className = 'mb-4';
        distritoDiv.innerHTML = `
          <label class="block text-sm font-medium text-slate-300 mb-2">Filtrar por Distrito:</label>
          <select id="selectDistrito" class="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all">
            <option value="">Todos os Distritos</option>
            ${Object.entries(DISTRITOS).map(([id, nome]) => `<option value="${id}">${nome}</option>`).join('')}
          </select>
        `;
        // Inserir antes da label/select atual
        parent.insertBefore(distritoDiv, parent.firstChild);

        document.getElementById('selectDistrito').addEventListener('change', (e) => {
          popularUnidades(e.target.value);
        });
      }
    }
  }

  function popularUnidades(distritoFiltro) {
    const select = document.getElementById('selectUnidade');
    if (!select) return;

    select.innerHTML = '<option value="" disabled selected>Selecione uma unidade...</option>';

    const filtradas = distritoFiltro
      ? unidadesBase.filter(u => u.distrito === distritoFiltro)
      : unidadesBase;

    // Agrupar por tipo para organização
    const porTipo = {};
    filtradas.forEach(u => {
      if (!porTipo[u.tipo]) porTipo[u.tipo] = [];
      porTipo[u.tipo].push(u);
    });

    Object.entries(porTipo).forEach(([tipo, lista]) => {
      const optgroup = document.createElement('optgroup');
      optgroup.label = tipo;
      lista.forEach(u => {
        const option = document.createElement('option');
        option.value = u.busca;
        option.textContent = u.nome;
        optgroup.appendChild(option);
      });
      select.appendChild(optgroup);
    });
  }

  async function carregarDadosUnidade(unidade) {
    if (window.Logger) window.Logger.debug(`🏥 carregarDadosUnidade: ${unidade.nome}`);

    const container = document.getElementById('unidadeConteudo');
    if (!container) return;

    container.innerHTML = `
      <div class="glass rounded-2xl p-12 text-center">
        <div class="text-4xl mb-4 animate-bounce text-cyan-400">
          <i data-lucide="loader-2" class="w-12 h-12 mx-auto animate-spin"></i>
        </div>
        <p class="text-slate-400">Carregando dados de ${unidade.nome}...</p>
      </div>
    `;
    if (window.lucide) lucide.createIcons();

    try {
      // Buscar dados da API
      const url = `/api/unit/${encodeURIComponent(unidade.busca)}`;
      const data = await window.dataLoader?.load(url, {
        useDataStore: true,
        ttl: 10 * 60 * 1000
      }) || null;

      if (!data || ((!data.assuntos || data.assuntos.length === 0) && (!data.tipos || data.tipos.length === 0))) {
        container.innerHTML = `
          <div class="glass rounded-2xl p-12 text-center">
            <div class="text-6xl mb-4 text-slate-600">
              <i data-lucide="inbox" class="w-20 h-20 mx-auto"></i>
            </div>
            <h3 class="text-xl font-semibold text-slate-300 mb-2">Sem manifestações registradas</h3>
            <p class="text-slate-400">Não encontramos registros detalhados para esta unidade.</p>
          </div>
        `;
        if (window.lucide) lucide.createIcons();
        return;
      }

      renderizarInterfaceUnidade(container, unidade, data);

    } catch (error) {
      if (window.Logger) window.Logger.error(`Erro ao carregar ${unidade.nome}:`, error);
      container.innerHTML = `
        <div class="glass rounded-2xl p-12 text-center border border-red-500/30">
          <div class="text-6xl mb-4 text-red-500">
            <i data-lucide="alert-circle" class="w-20 h-20 mx-auto"></i>
          </div>
          <h3 class="text-xl font-semibold text-red-400 mb-2">Falha na comunicação</h3>
          <p class="text-slate-400">${error.message}</p>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
    }
  }

  function renderizarInterfaceUnidade(container, unidade, data) {
    const assuntos = data.assuntos || [];
    const tipos = data.tipos || [];

    container.innerHTML = `
      <div class="grid grid-cols-12 gap-6">
        <div class="col-span-12 lg:col-span-8 glass rounded-2xl p-5">
          <h3 class="font-semibold mb-4 text-cyan-400 flex items-center gap-2">
            <i data-lucide="clipboard-list" class="w-5 h-5"></i>
            <span>Principais Assuntos em ${unidade.nome}</span>
          </h3>
          <div id="unidadeAssuntos" class="space-y-2 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar"></div>
        </div>
        <div class="col-span-12 lg:col-span-4 glass rounded-2xl p-5 flex flex-col">
          <h3 class="font-semibold mb-4 text-violet-400 flex items-center gap-2">
            <i data-lucide="bar-chart-2" class="w-5 h-5"></i>
            <span>Perfil das Manifestações</span>
          </h3>
          <div class="flex-1 min-h-[300px] relative mt-4">
            <canvas id="unidadeTiposChart"></canvas>
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();

    renderListaAssuntos(document.getElementById('unidadeAssuntos'), assuntos);

    setTimeout(() => {
      const canvas = document.getElementById('unidadeTiposChart');
      if (canvas) renderGraficoTipos(canvas, tipos, unidade.busca);
    }, 150);

    atualizarKPIs(assuntos, tipos);
  }

  function renderListaAssuntos(container, assuntos) {
    if (!container) return;
    const maxValue = Math.max(...assuntos.map(d => d.quantidade), 1);

    container.innerHTML = assuntos.map((item, idx) => {
      const percent = (item.quantidade / maxValue) * 100;
      return `
        <div class="group flex items-center gap-3 py-3 border-b border-white/5 hover:bg-white/5 transition-colors px-2 rounded-lg">
          <div class="text-xs font-mono text-slate-500 w-6">${idx + 1}</div>
          <div class="flex-1 min-w-0">
            <div class="flex justify-between mb-1">
              <span class="text-sm text-slate-200 font-medium truncate pr-2" title="${item.assunto}">${item.assunto}</span>
              <span class="text-sm font-bold text-cyan-400">${item.quantidade}</span>
            </div>
            <div class="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div class="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-700" style="width: ${percent}%"></div>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  async function renderGraficoTipos(canvas, tipos, unitName) {
    if (!canvas || !tipos || tipos.length === 0) return;

    // Deletar gráfico anterior se existir
    if (window.Chart && window.Chart.getChart(canvas)) {
      window.Chart.getChart(canvas).destroy();
    }

    const labels = tipos.map(t => t.tipo);
    const values = tipos.map(t => t.quantidade);
    const chartId = `chartUnit_${unitName.replace(/[^a-z0-9]/gi, '')}_Types`;
    canvas.id = chartId;

    if (window.chartFactory) {
      await window.chartFactory.createDoughnutChart(chartId, labels, values, {
        legendPosition: 'bottom',
        cutout: '70%',
        onClick: true
      });
    }
  }

  function atualizarKPIs(assuntos, tipos) {
    const total = assuntos.reduce((acc, curr) => acc + curr.quantidade, 0);
    const elTotal = document.getElementById('kpiTotalUnidadeSaude');
    const elAssuntos = document.getElementById('kpiAssuntosUnicosUnidade');
    const elTipos = document.getElementById('kpiTiposUnicosUnidade');
    const elComum = document.getElementById('kpiAssuntoMaisComumUnidade');

    if (elTotal) elTotal.textContent = total.toLocaleString('pt-BR');
    if (elAssuntos) elAssuntos.textContent = assuntos.length.toString();
    if (elTipos) elTipos.textContent = tipos.length.toString();
    if (elComum && assuntos.length > 0) {
      elComum.textContent = assuntos[0].assunto;
      elComum.title = assuntos[0].assunto;
    }
  }

  function mostrarMensagemSelecao() {
    const container = document.getElementById('unidadeConteudo');
    if (!container) return;
    container.innerHTML = `
      <div class="glass rounded-2xl p-12 text-center">
        <div class="text-6xl mb-4 text-slate-600">
          <i data-lucide="hospital" class="w-20 h-20 mx-auto"></i>
        </div>
        <h3 class="text-xl font-semibold text-slate-300 mb-2">Selecione uma Unidade de Saúde</h3>
        <p class="text-slate-400">Escolha uma unidade no menu acima para ver o detalhamento</p>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  // Inicialização
  function init() {
    if (window.createPageFilterListener) {
      window.createPageFilterListener({
        pageId: 'page-unidades-saude',
        listenerKey: '_unidadesSaudeListenerRegistered',
        loadFunction: loadUnidadesSaude
      });
    }
  }

  // Exportar globais
  window.loadUnidadesSaude = loadUnidadesSaude;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
