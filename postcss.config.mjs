// Tailwind CSS v4 runs as a PostCSS plugin. There is no tailwind.config.js any more:
// design tokens now live in app/globals.css under @theme.
const config = {
  plugins: { "@tailwindcss/postcss": {} },
};

export default config;
