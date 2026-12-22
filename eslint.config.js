import js from '@eslint/js'
import a11y from 'eslint-plugin-jsx-a11y'
import hooks from 'eslint-plugin-react-hooks'
import ts from 'typescript-eslint'

// Las dependencias van en un solo sentido: compartido → modulos → App
const prohibir = (...patterns) => ['error', { patterns }]
const SOLO_DATOS = { regex: 'compartido/supabase$|^@supabase', message: 'Solo datos.ts habla con Supabase.' }
const OTRO_MODULO = { regex: String.raw`^\.\./(?!\.\.)|modulos/`, message: 'Un módulo no usa archivos de otro; pásalo a compartido/.' }
const PROTOTIPO = { regex: 'prototipo', message: 'El código nuevo no depende del prototipo.' }

export default ts.config(
  // El prototipo se borra por bloques; mocks/ es la referencia aprobada
  { ignores: ['dist', 'mocks', 'supabase', 'src/prototipo', 'src/compartido/tipos-bd.ts'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ts.configs.recommended, hooks.configs.flat.recommended, a11y.flatConfigs.recommended],
  },
  { files: ['src/compartido/**/*.{ts,tsx}'], rules: { 'no-restricted-imports': prohibir({ regex: 'modulos/|App$', message: 'compartido/ no depende de los módulos.' }, PROTOTIPO) } },
  { files: ['src/modulos/**/*.{ts,tsx}'], rules: { 'no-restricted-imports': prohibir(OTRO_MODULO, PROTOTIPO) } },
  { files: ['src/modulos/**/*.tsx', 'src/modulos/**/reglas.ts'], ignores: ['**/*.test.tsx'], rules: { 'no-restricted-imports': prohibir(OTRO_MODULO, PROTOTIPO, SOLO_DATOS) } },
)
