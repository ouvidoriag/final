const fs = require('fs');
const path = 'public/scripts/pages/zeladoria/zeladoria-mapa.js';

try {
    const content = fs.readFileSync(path, 'utf8');
    const lines = content.split(/\r?\n/);

    // We want to keep lines 1-21 (indices 0-20)
    // Insert '  let map = null;'
    // Then keep lines 863-end (indices 862-end)
    // Line 863 is "let markersLayer = null;"

    // Safety check:
    if (!lines[862].includes('let markersLayer')) {
        console.error('Safety check failed: Line 863 does not contain "let markersLayer"');
        console.error('Actual line 863:', lines[862]);
        process.exit(1);
    }

    if (!lines[20].includes('*/')) {
        console.error('Safety check failed: Line 21 is not comment end');
        console.error('Actual line 21:', lines[20]);
        // Proceeding anyway as indexes might be slightly off if comments changed, but the chunk to remove begins after that.
    }

    const header = lines.slice(0, 21);
    const footer = lines.slice(862);

    const newContent = [
        ...header,
        '  let map = null;',
        ...footer
    ].join('\n');

    fs.writeFileSync(path, newContent);
    console.log('Successfully fixed zeladoria-mapa.js');

} catch (e) {
    console.error(e);
}
