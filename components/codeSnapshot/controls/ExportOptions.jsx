import { Download, ImageIcon, Link as LinkIcon, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toBlob, toPng, toSvg } from "html-to-image";
import { toast } from "sonner";
import useStore from "../store";
import { useHotkeys } from "react-hotkeys-hook";
import { toBase64 } from "@/utils";
import { useEffect, useState } from "react";

export default function ExportOptions({ targetRef }) {
  const { getEffectiveSettings } = useStore();
  const { title } = getEffectiveSettings();
  const baseurl = process.env.NEXT_PUBLIC_BASE_URL;

  const copyImage = async (e) => {
    e.preventDefault();
    const loading = toast.loading("Copying...");

    try {
      const imgBlob = await toBlob(targetRef.current, {
        pixelRatio: 2,
      });
      const img = new ClipboardItem({ "image/png": imgBlob });
      navigator.clipboard?.write([img]);
      toast.success("Image copied to clipboard!");
    } catch (error) {
      toast.error(error.message || "Something went wrong!");
    } finally {
      toast.dismiss(loading);
    }
  };

  const copyLink = (e) => {
    e.preventDefault();

    try {
      // BUGFIX: `getEffectiveSettings()` returns the actual live settings
      // object from the Zustand store by reference (not a copy). The
      // previous code did `delete state.isSharable; delete state.autoDetectLanguage;`
      // directly on that returned object — mutating the store's real state
      // outside of `set()`. Zustand never gets notified of this change (same
      // object reference in/out), so subscribers can silently miss updates
      // and the store ends up with fields removed that other code paths
      // (e.g. CodeSnapshot.jsx's `setEffectiveSettings`) expect to exist.
      // Fixed by destructuring into a brand-new plain object instead of
      // mutating the store's object.
      const { isSharable, autoDetectLanguage, code, ...shareableState } =
        getEffectiveSettings();

      const queryParams = new URLSearchParams({
        ...shareableState,
        code: toBase64(code),
      }).toString();
      navigator.clipboard?.writeText(`${baseurl}/code-snapshot?${queryParams}`);

      toast.success("Link copied to clipboard!");
    } catch (error) {
      toast.error(error.message || "Something went wrong!");
    }
  };

  const saveImage = async (e, name, format) => {
    e.preventDefault();
    const loading = toast.loading(`Exporting ${format} image...`);

    try {
      let imgUrl, filename;
      switch (format) {
        case "PNG":
          imgUrl = await toPng(targetRef.current, { pixelRatio: 2 });
          filename = `${name}.png`;
          break;
        case "SVG":
          imgUrl = await toSvg(targetRef.current, { pixelRatio: 2 });
          filename = `${name}.svg`;
          break;

        default:
          return;
      }

      const a = document.createElement("a");
      a.href = imgUrl;
      a.download = filename;
      a.click();

      setTimeout(() => {
        toast.dismiss(loading);
      }, 2000);

      toast.success("Exported successfully!");
    } catch (error) {
      toast.error(error.message || "Something went wrong!");
    } finally {
      toast.dismiss(loading);
    }
  };

  // Show the keys this computer actually uses.
  const [mod, setMod] = useState("Ctrl ");
  useEffect(() => {
    if (/Mac|iPhone|iPad/i.test(navigator.platform)) setMod("⌘ ");
  }, []);

  useHotkeys("mod+c", copyImage);
  useHotkeys("mod+shift+c", copyLink);
  useHotkeys("mod+s", (e) => saveImage(e, title, "PNG"));
  useHotkeys("mod+shift+s", (e) => saveImage(e, title, "SVG"));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="h-10">
          <Share className="mr-2" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem className="gap-2" onClick={copyImage}>
          <ImageIcon size={20} />
          Copy image
          <DropdownMenuShortcut>{mod}C</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2" onClick={copyLink}>
          <LinkIcon size={20} />
          Copy link
          <DropdownMenuShortcut>{mod}⇧ C</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="gap-2"
          onClick={(e) => saveImage(e, title, "PNG")}
        >
          <Download size={20} />
          Save as PNG
          <DropdownMenuShortcut>{mod}S</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="gap-2"
          onClick={(e) => saveImage(e, title, "SVG")}
        >
          <Download size={20} />
          Save as SVG
          <DropdownMenuShortcut>{mod}⇧ S</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
