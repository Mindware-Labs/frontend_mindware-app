/** Los mismos requisitos que comprueba el servidor, en `backend/src/crypto.rs`. */
export const passwordRules: { label: string; met: (password: string) => boolean }[] = [
  { label: 'Mayúsculas y minúsculas', met: (password) => /\p{Lu}/u.test(password) && /\p{Ll}/u.test(password) },
  { label: 'Al menos un número', met: (password) => /\p{N}/u.test(password) },
  { label: 'Un carácter especial', met: (password) => /[^\p{L}\p{N}]/u.test(password) },
  { label: 'Al menos 12 caracteres', met: (password) => [...password].length >= 12 },
]

export const missingRules = (password: string) => passwordRules.filter(({ met }) => !met(password)).length
