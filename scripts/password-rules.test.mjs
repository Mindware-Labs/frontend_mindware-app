// Los requisitos que se ven al crear una contraseña. El servidor tiene las mismas pruebas en `crypto.rs`.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { missingRules } from '../src/ui/passwordRules.ts'

test('cuenta los requisitos que faltan', () => {
  const cases = {
    '': 4,
    corta: 4,
    'tambor nube lagarto vela': 2,
    'Tambor nube lagarto vela': 1,
    Tambor7nube7lagarto7vela: 1,
    'Ñandú 7!': 1,
    'Tambor nube 7 lagarto vela': 0,
  }
  for (const [password, missing] of Object.entries(cases)) assert.equal(missingRules(password), missing, password)
})
