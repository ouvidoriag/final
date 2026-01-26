const fs = require('fs');
const path = 'public/scripts/pages/ouvidoria/unidades-saude.js';

function checkBalance(text) {
    const stack = [];
    let inString = false;
    let stringChar = '';
    let inLineComment = false;

    const lines = text.split('\n');
    let lineNum = 1;

    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const nextChar = text[i + 1];

        if (char === '\n') {
            lineNum++;
            inLineComment = false;
            continue;
        }

        if (inLineComment) continue;

        if (inString) {
            if (char === '\\') {
                i++; // Skip escaped char
            } else if (char === stringChar) {
                inString = false;
            }
            continue;
        }

        // Check for comments
        if (char === '/' && nextChar === '/') {
            inLineComment = true;
            i++;
            continue;
        }

        if (char === '"' || char === "'" || char === '`') {
            inString = true;
            stringChar = char;
            continue;
        }

        // Brackets
        if (['{', '(', '['].includes(char)) {
            stack.push({ char, line: lineNum });
        } else if (['}', ')', ']'].includes(char)) {
            if (stack.length === 0) {
                console.log(`Error: Unexpected ${char} at line ${lineNum}`);
                return;
            }
            const last = stack.pop();
            const expected = last.char === '{' ? '}' : last.char === '(' ? ')' : ']';
            if (char !== expected) {
                console.log(`Error: Mismatched ${char} at line ${lineNum}. Expected ${expected} (from line ${last.line})`);
                return;
            }

            if (stack.length === 0) {
                console.log(`INFO: Stack became empty at line ${lineNum} (Closed ${last.char} from line ${last.line})`);
                if (global.emptyCount === undefined) global.emptyCount = 0;
                global.emptyCount++;
                if (global.emptyCount > 5) process.exit(0);
            }
        }
    }

    if (stack.length > 0) {
        const last = stack[stack.length - 1];
        console.log(`Error: Unclosed ${last.char} from line ${last.line} at end of file`);
    } else {
        console.log('File structure seems balanced.');
    }
}

try {
    const content = fs.readFileSync(path, 'utf8');
    checkBalance(content);
} catch (e) {
    console.error(e);
}
