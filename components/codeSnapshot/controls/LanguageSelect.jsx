import { languages } from "@/data/codeSnapshotConfig";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import useStore from "../store";
import { WandSparkles } from "lucide-react";
import flourite from "flourite";

export default function LanguageSelect() {
  const { getEffectiveSettings, setEffectiveSettings } = useStore();
  const { autoDetectLanguage, code, language, title } = getEffectiveSettings();

  const handleTitleChange = (lang1) => {
    const { extension } = languages[lang1];
    let newTitle;
    const oldTitle = title?.split(".")[0];
    if (extension.includes(".")) {
      if (title.includes(".")) newTitle = oldTitle + extension;
      else newTitle = "main" + extension;
    } else newTitle = extension;
    setEffectiveSettings({ title: newTitle });
  };

  const handleChange = (lang) => {
    if (lang === "auto-detect") {
      const lang1 = flourite(code, {
        noUnknown: true,
      }).language.toLowerCase();

      if (languages[lang1]) {
        if (lang1 !== lang) {
          handleTitleChange(lang1);
          setEffectiveSettings({ language: lang1 });
        }
        setEffectiveSettings({ autoDetectLanguage: true });
      }
    } else {
      handleTitleChange(lang);
      setEffectiveSettings({
        autoDetectLanguage: false,
        language: lang,
        code: languages[lang].codeSnippet,
      });
    }
  };

  return (
    <div>
      <label className="block mb-2 text-xs font-medium text-muted-foreground">
        Language
      </label>
      <Select value={language} onValueChange={handleChange}>
        <SelectTrigger aria-label="Language" className="w-44">
          {autoDetectLanguage && <WandSparkles className="mr-2" size={20} />}
          <SelectValue placeholder="Select Language" />
        </SelectTrigger>
        <SelectContent className="max-h-[500px]">
          <SelectItem value="auto-detect">Auto Detect</SelectItem>
          {Object.entries(languages).map(([lang, value]) => (
            <SelectItem key={lang} value={lang}>
              {value.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
