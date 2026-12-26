// eslint.config.mjs
// ESLint 9 flat config — required because `next lint` is removed in Next.js 16.
// Run linting with: npm run lint  (which calls `eslint .`)
//

import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [...nextVitals, { ignores: [".next/**", "node_modules/**"] }];

export default eslintConfig;
