const fs = require('fs');
const path = require('path');

function collectFiles(dir, outfile) {
    let result = '';
    const files = fs.readdirSync(dir);
    for (const file of files) {
        if (file.endsWith('.js') || file.endsWith('.jsx')) {
            result += `\n\n--- FILE: ${file} ---\n`;
            result += fs.readFileSync(path.join(dir, file), 'utf-8');
        }
    }
    fs.writeFileSync(outfile, result);
}

collectFiles('f:/lms/frontend/src/services', 'f:/lms/frontend_services.txt');
collectFiles('f:/lms/adminpanel/src/services', 'f:/lms/adminpanel_services.txt');

// also collect auth context
fs.writeFileSync('f:/lms/frontend_auth.txt', fs.readFileSync('f:/lms/frontend/src/context/AuthContext.jsx', 'utf-8'));
fs.writeFileSync('f:/lms/adminpanel_auth.txt', fs.readFileSync('f:/lms/adminpanel/src/context/AuthContext.jsx', 'utf-8'));

// also collect mock data
fs.writeFileSync('f:/lms/frontend_mock.txt', fs.readFileSync('f:/lms/frontend/src/utils/mockData.js', 'utf-8'));
fs.writeFileSync('f:/lms/adminpanel_mock.txt', fs.readFileSync('f:/lms/adminpanel/src/utils/seedData.js', 'utf-8'));

console.log('Done');
