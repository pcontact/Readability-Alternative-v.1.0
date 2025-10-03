import fs from 'fs';
import Readability from '../src/Readability.js';

const html = fs.readFileSync('example.html', 'utf-8');
const reader = new Readability(html, { minTextLength: 60 });
const article = reader.parse();

console.log(article.textContent);
