/**
 * Remove generic imgKey arg from item() calls in productCatalog.js
 */
const fs = require('fs')
const path = require('path')

const file = path.join(__dirname, 'productCatalog.js')
const lines = fs.readFileSync(file, 'utf8').split('\n')
let count = 0

const out = lines.map(line => {
  if (!line.trim().startsWith('item(')) return line
  const next = line.replace(/,\s*(\d+),\s*(\d+),\s*'[a-z][a-z0-9]*',\s*'/, ', $1, $2, \'')
  if (next !== line) count++
  return next
})

fs.writeFileSync(file, out.join('\n'))
console.log(`Removed imgKey from ${count} item() calls`)
