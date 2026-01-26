const fs = require('fs');
const path = 'public/scripts/pages/zeladoria/zeladoria-mapa.js';
try {
    const content = fs.readFileSync(path, 'utf8');
    const lines = content.split('\n');
    const startLine = 1830; // 0-indexed: 1831 -> 1830
    const endLine = 2002;

    let depth = 0; // Relative depth

    // We assume depth is 0 at startLine (before function)

    for (let i = startLine; i < endLine; i++) {
        const line = lines[i];
        let cleanLine = line.split('//')[0];

        for (let j = 0; j < cleanLine.length; j++) {
            const char = cleanLine[j];
            if (char === '{') {
                depth++;
                // console.log(`Line ${i+1}: { -> ${depth}`);
            }
            else if (char === '}') {
                depth--;
                console.log(`Line ${i + 1}: } -> ${depth} : ${line.trim()}`);
            }

            if (depth < 0) {
                console.log(`HIT NEGATIVE DEPTH at Line ${i + 1}`);
            }
        }
    }
} catch (e) { console.error(e); }
