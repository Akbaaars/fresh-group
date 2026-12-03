const fs = require('fs');
const prettier = require('prettier');

const filePath = 'D:\\fresh-group\\backend\\src\\platform\\platform.integration.test.ts';

fs.readFile(filePath, 'utf8', (err, content) => {
  if (err) {
    console.error('Error reading file:', err);
    return;
  }
  
  prettier.format(content, {
    parser: 'typescript'
  }).then(formatted => {
    fs.writeFileSync(filePath, formatted);
    console.log('Prettier formatted successfully');
  }).catch(err => {
    console.error('Prettier error:', err.message);
  });
});