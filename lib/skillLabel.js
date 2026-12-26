// Skill ids are lowercase keys. These are how people actually write them.
const NAMES = {
  "11ty": "11ty", amplify: "Amplify", angular: "Angular", apachecordova: "Apache Cordova",
  authjs: "Auth.js", aws: "AWS", backbonejs: "Backbone.js", c: "C", "c++": "C++",
  canvasjs: "CanvasJS", chartjs: "Chart.js", chatgpt: "ChatGPT", circleci: "CircleCI",
  claude: "Claude", "claude code": "Claude Code", cockroachdb: "CockroachDB",
  codeigniter: "CodeIgniter", coffeescript: "CoffeeScript", couchdb: "CouchDB",
  csharp: "C#", css: "CSS", d3js: "D3.js", dotnet: ".NET", ffmpeg: "FFmpeg", gcp: "GCP",
  "github copilot": "GitHub Copilot", graphql: "GraphQL", gtk: "GTK", html: "HTML",
  ifttt: "IFTTT", invision: "InVision", javascript: "JavaScript", mariadb: "MariaDB",
  matlab: "MATLAB", mongodb: "MongoDB", mssql: "SQL Server", mysql: "MySQL", n8n: "n8n",
  nativescript: "NativeScript", nestjs: "NestJS", nextjs: "Next.js", nginx: "NGINX",
  nodejs: "Node.js", nuxtjs: "Nuxt", objectivec: "Objective-C", openai: "OpenAI",
  opencv: "OpenCV", openresty: "OpenResty", "payment-gateway": "Payment gateway",
  php: "PHP", postgresql: "PostgreSQL", pytorch: "PyTorch", qt: "Qt",
  rabbitmq: "RabbitMQ", "radix-ui": "Radix UI", rails: "Rails",
  "react-flow": "React Flow", "react-hook-form": "React Hook Form",
  reactnative: "React Native", scikit_learn: "scikit-learn", "shadcn-ui": "shadcn/ui",
  "socket.io": "Socket.IO", springboot: "Spring Boot", sqlite: "SQLite",
  "tanstack-query": "TanStack Query", tensorflow: "TensorFlow", travisci: "Travis CI",
  typescript: "TypeScript", v0: "v0", vscode: "VS Code", vuejs: "Vue.js",
  vuepress: "VuePress", webassembly: "WebAssembly", wxwidgets: "wxWidgets", xd: "Adobe XD",
  "yt-dlp": "yt-dlp", "monaco-editor": "Monaco Editor",
};

// Anything not listed just gets a capital letter on each word.
export const skillLabel = (id) =>
  NAMES[id] ?? id.replace(/(^|\s)\S/g, (m) => m.toUpperCase());
