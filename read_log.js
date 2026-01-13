const fs = require('fs');
const path = require('path');

const filename = process.argv[2];
const outfile = process.argv[3];

if (!filename || !outfile) {
    console.error('Usage: node read_log.js <input> <output>');
    process.exit(1);
}

try {
    let content;
    try {
        content = fs.readFileSync(filename, 'utf16le');
    } catch (e) {
        content = fs.readFileSync(filename, 'utf8');
    }
    fs.writeFileSync(outfile, content, 'utf8');
    console.log('Done');
} catch (e) {
    console.error('Failed:', e);
}
