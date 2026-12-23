// Sistema de diseño: paleta de Odoo (morado y turquesa) sobre neutros con un toque de morado.
module.exports = {
  content: ['./src/*.{js,jsx,html}'],
  theme: {
    extend: {
      colors: {
        primary: '#714B67',
        teal: '#017E84',
        ink: '#1F1720',
        body: '#554A56',
        muted: '#6F6370',
        line: '#EBE3E9',
        tint: '#F6F0F5',
        panel: '#FBF8FA',
      },
      fontFamily: {
        sans: ['Geist', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
    },
  },
};
