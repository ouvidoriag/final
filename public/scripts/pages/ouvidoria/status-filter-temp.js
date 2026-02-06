/**
 * Script para adicionar event listener ao filtro de status
 * Este script deve ser executado após o carregamento da página
 */

// Adicionar event listener ao filtro de status
document.addEventListener('DOMContentLoaded', () => {
    const filtroStatus = document.getElementById('filtroStatusOverview');

    if (filtroStatus) {
        filtroStatus.addEventListener('change', async () => {
            const statusValue = filtroStatus.value;

            // Recarregar dados com o filtro aplicado
            if (window.Logger) {
                window.Logger.info(`🔄 Filtro de status alterado para: ${statusValue || 'Todos'}`);
            }

            // Forçar recarga dos dados
            if (window.location.hash === '#overview' || window.location.hash === '') {
                // Recarregar a página overview com o novo filtro
                window.location.reload();
            }
        });

        console.log('✅ Event listener do filtro de status adicionado');
    } else {
        console.warn('⚠️ Elemento filtroStatusOverview não encontrado');
    }
});
