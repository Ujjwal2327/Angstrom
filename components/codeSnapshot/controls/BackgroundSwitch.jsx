import useStore from "../store";
import { Switch } from "@/components/ui/switch";

export default function BackgroundSwitch() {
  const { getEffectiveSettings, setEffectiveSettings } = useStore();
  const { showBackground } = getEffectiveSettings();

  return (
    <div>
      <label className="block mb-2 text-xs font-medium text-muted-foreground">
        Background
      </label>
      <Switch
        aria-label="Background"
        checked={showBackground}
        onCheckedChange={(checked) =>
          setEffectiveSettings({ showBackground: checked })
        }
        size="sm"
        className="mt-2"
      />
    </div>
  );
}
