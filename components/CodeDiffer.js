"use client";
import { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Settings } from "lucide-react";
import { useTheme } from "next-themes";
import { DiffEditor } from "@monaco-editor/react";
import { defineAngstromTheme } from "@/lib/monacoTheme";
import {
  themes,
  tabSizes,
  fontSizes,
  fontFamilies,
  languages,
} from "@/data/codeDifferConfig";

export default function CodeDiffer({
  language = "javascript",
  theme = "angstrom",
  fontSize = 14,
  fontFamily = "Source Code Pro, monospace",
  isWrappable = true,
  tabSize = 4,
  editorHeight = "100vh",
  editorWidth = "100%",
}) {
  const [differSettings, setDifferSettings] = useState({
    language,
    theme,
    fontSize,
    fontFamily,
    isWrappable,
    tabSize,
    editorHeight,
    editorWidth,
  });

  useEffect(() => {
    const storedSettings = JSON.parse(localStorage.getItem("differSettings:v2"));
    if (storedSettings) {
      setDifferSettings((prev) => ({
        ...prev,
        ...storedSettings,
      }));
    }
    function updateEditorHeight() {
      setDifferSettings((prev) => ({
        ...prev,
        editorHeight: `calc(${window.innerHeight}px - 16rem)`,
      }));
    }
    updateEditorHeight();
    window.addEventListener("resize", updateEditorHeight);

    return () => window.removeEventListener("resize", updateEditorHeight);
  }, []);

  const { resolvedTheme } = useTheme();

  // Phones have no room for two panes, and Monaco's one-column view cannot
  // edit the original. So they get a tab each for the two texts and the diff.
  const [narrow, setNarrow] = useState(false);
  const [view, setView] = useState("original");
  const [text, setText] = useState("");
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  // Monaco's wordWrap option only reaches the right side, so set the left one here.
  const [editor, setEditor] = useState(null);
  useEffect(() => {
    if (!editor) return;
    const left = editor.getOriginalEditor();
    // In the one-column view the left side is hidden and tiny. Forcing wrap there
    // breaks it one letter per line and fills the diff with blank blocks.
    const mode = differSettings.isWrappable && !narrow ? "on" : "off";
    // The diff view can leave the left side forced "off", so override that too.
    const apply = () => left.updateOptions({ wordWrapOverride1: mode, wordWrapOverride2: mode });
    apply();
    const onResize = left.onDidLayoutChange(apply);
    return () => onResize.dispose();
  }, [editor, differSettings, narrow]);

  const typing = narrow && view !== "diff";
  useEffect(() => {
    if (editor && typing) setText(editor.getModel()[view].getValue());
  }, [editor, typing, view]);

  const handleChange = (key, value) => {
    setDifferSettings((prev) => {
      const updatedSettings = {
        ...prev,
        [key]: value,
      };
      localStorage.setItem("differSettings:v2", JSON.stringify(updatedSettings));
      return updatedSettings;
    });
  };

  return (
    <div className="flex h-full min-h-[20rem] flex-col gap-2">
      <div className="flex items-center justify-between flex-wrap">
        <div className="flex items-center gap-x-5">
          <Select
            value={differSettings.language}
            onValueChange={(value) => handleChange("language", value)}
          >
            <SelectTrigger className="w-[180px]" aria-label="Language">
              <SelectValue placeholder="Language" />
            </SelectTrigger>
            <SelectContent>
              {languages.map((lang) => (
                <SelectItem key={lang} value={lang}>
                  {lang}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Dialog>
            <DialogTrigger asChild>
              <button type="button" aria-label="Editor settings" className="cursor-pointer">
                <Settings size={20} />
              </button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Editor settings</DialogTitle>
              <div className="flex flex-col gap-y-2">
                <div className="flex items-center justify-between h-10">
                  <label>Wrap lines</label>
                  <Switch
                    checked={differSettings.isWrappable}
                    onCheckedChange={(value) =>
                      handleChange("isWrappable", value)
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label>Font size</label>
                  <Select
                    value={differSettings.fontSize}
                    onValueChange={(value) => handleChange("fontSize", value)}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder={differSettings.fontSize} />
                    </SelectTrigger>
                    <SelectContent>
                      {fontSizes.map((size) => (
                        <SelectItem key={size} value={size}>
                          {size}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <label>Font</label>
                  <Select
                    value={differSettings.fontFamily}
                    onValueChange={(value) => handleChange("fontFamily", value)}
                  >
                    <SelectTrigger
                      className="w-[180px]"
                      style={{ fontFamily: differSettings.fontFamily }}
                    >
                      <SelectValue placeholder={differSettings.fontFamily} />
                    </SelectTrigger>
                    <SelectContent>
                      {fontFamilies.map((family) => (
                        <SelectItem
                          key={family}
                          value={family}
                          style={{ fontFamily: family }}
                        >
                          {family.split(",")[0].trim()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <label>Theme</label>
                  <Select
                    value={differSettings.theme}
                    onValueChange={(value) => handleChange("theme", value)}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder={differSettings.theme} />
                    </SelectTrigger>
                    <SelectContent>
                        {themes.map((theme) => (
                          <SelectItem key={theme} value={theme}>
                            {theme}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <label>Tab size</label>
                  <Select
                    value={differSettings.tabSize}
                    onValueChange={(value) => handleChange("tabSize", value)}
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder={differSettings.tabSize} />
                    </SelectTrigger>
                    <SelectContent>
                      {tabSizes.map((size) => (
                        <SelectItem key={size} value={size}>
                          {size}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {narrow && (
        <div role="group" aria-label="View" className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-card p-1">
          {[["original", "Original"], ["modified", "Changed"], ["diff", "Compare"]].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              aria-pressed={view === key}
              className={`cursor-pointer rounded-md py-1.5 text-sm ${view === key ? "bg-sand" : "text-muted-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {!narrow && (
        <div className="grid grid-cols-2 px-4 text-sm text-muted-foreground">
          <span>Original</span>
          <span className="pl-4">Changed (paste or type on either side)</span>
        </div>
      )}

      <div className="relative min-h-0 flex-1 overflow-hidden rounded-xl border border-border bg-card py-2">
        {typing && (
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              editor.getModel()[view].setValue(e.target.value);
            }}
            disabled={!editor}
            aria-label={view === "original" ? "Original text" : "Changed text"}
            placeholder={view === "original" ? "Paste the original here" : "Paste the changed version here"}
            wrap={differSettings.isWrappable ? "soft" : "off"}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            style={{ fontFamily: differSettings.fontFamily, tabSize: differSettings.tabSize }}
            className="absolute inset-0 z-10 resize-none bg-card p-3 text-base focus:outline-none"
          />
        )}
        {/* <MonacoEditor */}
        <DiffEditor
          beforeMount={defineAngstromTheme}
          theme={differSettings.theme === "angstrom" && resolvedTheme === "dark" ? "angstrom-dark" : differSettings.theme}
          language={differSettings.language}
          options={{
            fontSize: differSettings.fontSize,
            wordWrap: differSettings.isWrappable ? "on" : "off",
            diffWordWrap: differSettings.isWrappable ? "on" : "off",
            renderValidationDecorations: "off",
            automaticLayout: true,
            tabSize: differSettings.tabSize,
            scrollBeyondLastLine: false,
            originalEditable: true,
            renderSideBySide: !narrow,
            useInlineViewWhenSpaceIsLimited: true,
            renderMarginRevertIcon: !narrow,
            renderGutterMenu: !narrow,
            renderOverviewRuler: !narrow,
            lineNumbersMinChars: narrow ? 3 : 5,
            fontFamily: differSettings.fontFamily,
          }}
          width={differSettings.editorWidth}
          height="100%"
          onMount={setEditor}
        />
      </div>
    </div>
  );
}
