const fs = require('fs');
const path = require('path');

function printTree(dir, prefix = '', ignore = ['node_modules', '.git', 'dist', 'build', '.next']) {
    let result = '';
    const files = fs.readdirSync(dir);
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (ignore.includes(file)) continue;
        const filePath = path.join(dir, file);
        const isLast = i === files.length - 1;
        const stat = fs.statSync(filePath);
        result += prefix + (isLast ? '└── ' : '├── ') + file + '\n';
        if (stat.isDirectory()) {
            result += printTree(filePath, prefix + (isLast ? '    ' : '│   '), ignore);
        }
    }
    return result;
}

fs.writeFileSync('f:/lms/frontend_tree.txt', printTree('f:/lms/frontend'));
fs.writeFileSync('f:/lms/adminpanel_tree.txt', printTree('f:/lms/adminpanel'));
console.log('Done');
