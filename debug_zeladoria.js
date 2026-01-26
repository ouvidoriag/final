const fs = require('fs');
const path = 'public/scripts/pages/zeladoria/zeladoria-mapa.js';
try {
    const content = fs.readFileSync(path, 'utf8');
    let depth = 0;
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        // Ignore comments? Simple parsing provided, ignoring strings/comments might be needed but usually code structure is clean enough or error is obvious.
        // Let's simple count for now. If it fails, I'll improve.
        // Actually, ignoring // comments is easy.
        let cleanLine = line.split('//')[0];

        for (let j = 0; j < cleanLine.length; j++) {
            const char = cleanLine[j];
            if (char === '{') depth++;
            else if (char === '}') depth--;

            if (depth < 0) {
                console.log(`Extra } found at line ${i + 1}, char ${j + 1}`);
                console.log(`Line content: ${line}`);
                process.exit(0);
            }
        }
    }
    console.log('Final depth:', depth);
} catch (e) { console.error(e); }
