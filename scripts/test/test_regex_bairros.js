const samples = [
    "leiros, 1204 - Vila Leopoldina, Duque de Caxias - RJ, 25035-175, Brasil",
    "Ipixuna, 1482 - Vila Leopoldina, Duque de Caxias - RJ, 25035-330, Brasil",
    "Medeiros, 1172 - Gramacho, Duque de Caxias - RJ, 25035-175, Brasil",
    "Kennedy, 614 - Dr. Laureano, Duque de Caxias - RJ, 25060-470, Brasil",
    "smeralda - Jardim Primavera, Duque de Caxias - RJ, 25215-260, Brasil",
    "Roberto Silveira, 31 - Centro, Duque de Caxias - RJ, 25070-005, Brasil",
    "Kennedy, 350 - Corte Oito, Duque de Caxias - RJ, 25060-470, Brasil",
    "Franco, 1570 - Vila Leopoldina, Duque de Caxias - RJ, 25035-245, Brasil",
    "Rua Sem Numero - Xerém, Duque de Caxias - RJ",
    "Avenida Perimetral, S/N - 25 de Agosto, Duque de Caxias"
];

function cleanBairro(rawBairro) {
    if (!rawBairro) return null;

    const str = String(rawBairro);

    // Strategy: Split by " - " and take the part immediately following it
    if (str.includes(' - ')) {
        const parts = str.split(' - ');
        // Usually the format is "Street - Neighborhood" or "Street, Num - Neighborhood"
        // So Neighborhood is typically at index 1.
        // However, sometimes street names have hyphens. But usually address components are purely separated by " - ".

        // Let's try to find the part that looks like a neighborhood
        // We know it usually precedes ", Duque de Caxias" or ", D. Caxias"

        let candidate = parts[1]; // Default to second part

        // Refined logic: Look for the part containing the neighborhood.
        // It is often followed by ", Duque de Caxias"

        // If we scan the original string for ", Duque de Caxias", the thing before it and after " - " is the neighborhood.

        // Regex approach might be safer:
        // /-\s*([^,]+),\s*Duque de Caxias/

        const cityMarkers = [", Duque de Caxias", ", Duque De Caxias", ", duque de caxias", "- Duque de Caxias", ", Belford Roxo", ", RJ"];

        // Try to clean the candidate part
        if (candidate) {
            // If candidate contains the city marker, strip it
            for (const marker of cityMarkers) {
                if (candidate.toLowerCase().includes(marker.toLowerCase())) {
                    candidate = candidate.split(new RegExp(marker, 'i'))[0];
                    break;
                }
            }

            // Also strip comma if it's just a comma separator to next field (state/city)
            if (candidate.includes(',')) {
                candidate = candidate.split(',')[0];
            }

            return candidate.trim();
        }
    }

    return str;
}

console.log("Testing Logic:\n");
samples.forEach(s => {
    console.log(`Original: ${s.substring(0, 40)}...`);
    console.log(`Extracted: "${cleanBairro(s)}"`);
    console.log('---');
});
