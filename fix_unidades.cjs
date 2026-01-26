const fs = require('fs');
const path = 'public/scripts/pages/ouvidoria/unidades-saude.js';
try {
    let content = fs.readFileSync(path, 'utf8');
    // Replace backslash-backtick with backtick
    content = content.replace(/\\`/g, '`');
    // Replace backslash-dollar with dollar
    content = content.replace(/\\\$/g, '$');
    // Fix < div
    content = content.replace(/< div/g, '<div');
    fs.writeFileSync(path, content);
    console.log('Fixed unidades-saude.js');
} catch (e) {
    console.error(e);
}
