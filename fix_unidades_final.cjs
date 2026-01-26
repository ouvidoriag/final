const fs = require('fs');
const path = 'public/scripts/pages/ouvidoria/unidades-saude.js';

try {
    const content = fs.readFileSync(path, 'utf8');
    const lines = content.split(/\r?\n/);

    // We want to remove lines 1-377 (indices 0-376)
    // Line 377 is "})();" -> Index 376.
    // Line 378 is empty.

    // The second half starts at index 377 (line 378).
    const newBody = lines.slice(377).join('\n');

    const newContent = '(() => {\n' + newBody;

    fs.writeFileSync(path, newContent);
    console.log('Successfully fixed unidades-saude.js');

} catch (e) {
    console.error(e);
}
