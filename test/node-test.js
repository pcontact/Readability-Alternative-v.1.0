import fs from 'fs';
import Readability from '../src/Readability.js';

const html = fs.readFileSync('example.html', 'utf-8');
const reader = new Readability(html);
const article = reader.parse();

console.assert(article.textContent.length > 0, "Text extraction failed");
console.log("Node.js test passed!");
