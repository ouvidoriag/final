/**
 * Pipeline para Análise por Tema e Mês
 * Retorna distribuição de manifestações agrupadas por tema e mês
 */

/**
 * Construir pipeline de tema por mês
 * @param {Object} filters - Filtros a aplicar
 * @returns {Array} Pipeline MongoDB
 */
export function buildTemaMesPipeline(filters = {}) {
    const pipeline = [];

    // Construir $match a partir dos filtros
    // Suporta filtros complexos (objeto MongoDB) ou simples
    const match = buildMatchFromFilters(filters);

    if (Object.keys(match).length > 0) {
        pipeline.push({ $match: match });
    }

    // Agrupar por tema e mês
    pipeline.push(
        {
            $addFields: {
                dateField: {
                    $cond: {
                        // PRIORIDADE 1: dataCriacaoIso (data real da manifestação)
                        if: { $ne: ['$dataCriacaoIso', null] },
                        then: { $dateFromString: { dateString: { $concat: ['$dataCriacaoIso', 'T00:00:00Z'] } } },
                        else: {
                            // PRIORIDADE 2: dataDaCriacao (fallback se dataCriacaoIso não existir)
                            $cond: {
                                if: { $ne: ['$dataDaCriacao', null] },
                                then: {
                                    $dateFromString: {
                                        dateString: {
                                            $cond: {
                                                // Se dataDaCriacao já está em formato ISO (YYYY-MM-DD), usar diretamente
                                                if: { $regexMatch: { input: '$dataDaCriacao', regex: /^\d{4}-\d{2}-\d{2}/ } },
                                                then: { $concat: ['$dataDaCriacao', 'T00:00:00Z'] },
                                                // Se está em formato DD/MM/YYYY, converter para YYYY-MM-DD
                                                else: {
                                                    $cond: {
                                                        if: { $regexMatch: { input: '$dataDaCriacao', regex: /^\d{2}\/\d{2}\/\d{4}/ } },
                                                        then: {
                                                            $concat: [
                                                                { $substr: ['$dataDaCriacao', 6, 4] }, // ano (posições 6-9)
                                                                '-',
                                                                { $substr: ['$dataDaCriacao', 3, 2] }, // mês (posições 3-4)
                                                                '-',
                                                                { $substr: ['$dataDaCriacao', 0, 2] }, // dia (posições 0-1)
                                                                'T00:00:00Z'
                                                            ]
                                                        },
                                                        // Tentar parsear como está (pode ser outro formato)
                                                        else: { $concat: ['$dataDaCriacao', 'T00:00:00Z'] }
                                                    }
                                                }
                                            }
                                        },
                                        onError: null
                                    }
                                },
                                else: null
                            }
                        }
                    }
                }
            }
        },
        {
            $match: {
                tema: { $exists: true, $ne: null, $ne: '' },
                dateField: { $ne: null }
            }
        },
        {
            $group: {
                _id: {
                    tema: '$tema',
                    year: { $year: '$dateField' },
                    month: { $month: '$dateField' }
                },
                count: { $sum: 1 }
            }
        },
        {
            $project: {
                _id: 0,
                tema: '$_id.tema',
                month: {
                    $concat: [
                        { $toString: '$_id.year' },
                        '-',
                        {
                            $cond: {
                                if: { $lt: ['$_id.month', 10] },
                                then: { $concat: ['0', { $toString: '$_id.month' }] },
                                else: { $toString: '$_id.month' }
                            }
                        }
                    ]
                },
                count: 1
            }
        },
        { $sort: { tema: 1, month: 1 } }
    );

    return pipeline;
}

/**
 * Construir $match a partir de filtros (idêntico ao buildMatchFromFilters de overview.js)
 */
function buildMatchFromFilters(filters = {}) {
    if (!filters || typeof filters !== 'object' || Array.isArray(filters)) {
        return {};
    }

    const match = {};

    const filterFields = [
        'servidor', 'unidadeCadastro', 'status', 'tema', 'orgaos',
        'tipoDeManifestacao', 'canal', 'prioridade', 'assunto',
        'responsavel', 'unidadeSaude'
    ];

    for (const field of filterFields) {
        if (filters[field] !== undefined && filters[field] !== null) {
            if (typeof filters[field] === 'object' && !Array.isArray(filters[field]) && filters[field].constructor === Object) {
                if (filters[field].$in || filters[field].$regex || filters[field].$gte || filters[field].$lte) {
                    match[field] = filters[field];
                } else {
                    match[field] = filters[field];
                }
            } else if (Array.isArray(filters[field])) {
                match[field] = { $in: filters[field] };
            } else {
                match[field] = filters[field];
            }
        }
    }

    if (filters.dataCriacaoIso && typeof filters.dataCriacaoIso === 'object') {
        match.dataCriacaoIso = filters.dataCriacaoIso;
    } else if (filters.dataInicio || filters.dataFim) {
        const dateFilter = {};
        if (filters.dataInicio) dateFilter.$gte = filters.dataInicio;
        if (filters.dataFim) dateFilter.$lte = filters.dataFim;
        match.dataCriacaoIso = dateFilter;
    }

    return match;
}
