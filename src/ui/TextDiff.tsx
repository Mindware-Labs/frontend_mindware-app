import { useMemo } from 'react'
import css from './TextDiff.module.css'

type Piece = { text: string; kind: 'same' | 'old' | 'new' }

const MAX_WORDS = 1200

/** Compara palabra por palabra. Los espacios y saltos de línea cuentan, para conservar la forma. */
function compare(before: string, after: string): Piece[] {
  const [a, b] = [before.split(/(\s+)/), after.split(/(\s+)/)]
  if (a.length > MAX_WORDS || b.length > MAX_WORDS) {
    return [
      { text: before, kind: 'old' },
      { text: `\n${after}`, kind: 'new' },
    ]
  }
  // Longitud de la parte común más larga desde cada posición.
  const common = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      common[i]![j] = a[i] === b[j] ? common[i + 1]![j + 1]! + 1 : Math.max(common[i + 1]![j]!, common[i]![j + 1]!)
    }
  }
  const pieces: Piece[] = []
  const add = (text: string, kind: Piece['kind']) => {
    const last = pieces.at(-1)
    if (last?.kind === kind) last.text += text
    else if (text) pieces.push({ text, kind })
  }
  let [i, j] = [0, 0]
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      add(a[i++]!, 'same')
      j++
    } else if (i < a.length && (j === b.length || common[i + 1]![j]! >= common[i]![j + 1]!)) add(a[i++]!, 'old')
    else add(b[j++]!, 'new')
  }
  return pieces
}

/** Un texto con lo que se quitó y lo que se añadió. */
export function TextDiff({ before, after }: { before: string; after: string }) {
  const pieces = useMemo(() => compare(before, after), [before, after])
  return (
    <p className={css.diff}>
      {pieces.map(({ text, kind }, index) =>
        kind === 'same' ? (
          text
        ) : kind === 'old' ? (
          <del key={index}>
            <span className="sr-only"> Se quitó: </span>
            {text}
          </del>
        ) : (
          <ins key={index}>
            <span className="sr-only"> Se añadió: </span>
            {text}
          </ins>
        ),
      )}
    </p>
  )
}
