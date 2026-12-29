// Comprueba que las pantallas usen los componentes y colores comunes. Ver DISENO.md.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const src = fileURLToPath(new URL('../src/', import.meta.url))
const rules = [
  {
    applies: (file) => file.endsWith('.tsx') && !file.startsWith('ui/'),
    pattern: /<(button|input|select|textarea|table|dialog)[\s>]/g,
    message: (match) => `<${match[1]}> directo: usa el componente de src/ui`,
  },
  {
    applies: (file) => file.endsWith('.tsx'),
    pattern: /type="(date|time|datetime-local|month|week)"/g,
    message: (match) => `${match[0]} abre el selector del navegador: usa DateField o TimeField`,
  },
  {
    applies: (file) => /\.(css|tsx?)$/.test(file) && file !== 'styles/tokens.css',
    pattern: /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab)\((?!from)/gi,
    message: (match) => `color «${match[0]}» fuera de tokens.css: usa una variable`,
  },
]

const problems = []
for (const entry of readdirSync(src, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = join(entry.parentPath, entry.name)
  const file = relative(src, path).replaceAll('\\', '/')
  const text = readFileSync(path, 'utf8')
  for (const { applies, pattern, message } of rules) {
    if (!applies(file)) continue
    for (const match of text.matchAll(pattern)) {
      const line = text.slice(0, match.index).split('\n').length
      problems.push(`src/${file}:${line}  ${message(match)}`)
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('Diseño correcto: todo usa los componentes y colores comunes.')
