// Light ivory surface with warm, readable syntax colours.
export function defineAngstromTheme(monaco) {
  monaco.editor.defineTheme("angstrom", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "8a7c66", fontStyle: "italic" },
      { token: "keyword", foreground: "8a5f1c" },
      { token: "string", foreground: "4f6b35" },
      { token: "number", foreground: "a24f2c" },
      { token: "type", foreground: "356074" },
    ],
    colors: {
      "editor.background": "#fffcf5",
      "editor.foreground": "#24211e",
      "editorLineNumber.foreground": "#a8987c",
      "editor.lineHighlightBackground": "#f8f1e2",
      "editor.selectionBackground": "#f0dfbc",
      "diffEditor.insertedTextBackground": "#7a9a4a33",
      "diffEditor.removedTextBackground": "#c2603f30",
      focusBorder: "#b88a3e",
      "editorOverviewRuler.border": "#00000000",
      "scrollbarSlider.background": "#98703033",
      "scrollbarSlider.hoverBackground": "#98703055",
      "diffEditor.border": "#98703033",
    },
  });
  monaco.editor.defineTheme("angstrom-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: { "editor.background": "#1f1c19", "editor.foreground": "#efe8da",
      "editor.selectionBackground": "#6b5530",
      "editor.inactiveSelectionBackground": "#4a3d26",
      "editor.selectionHighlightBackground": "#6b553055",
      "editorCursor.foreground": "#d8b06a",
      focusBorder: "#b88a3e",
    },
  });
}
