"use client";
import dynamic from "next/dynamic";
import Loader from "@/components/ui/Loader";

// Shows the page at once and fetches the editor's code behind the loader.
const MarkdownEditorLoader = dynamic(() => import("./MarkdownEditor"), {
  ssr: false,
  loading: () => <Loader />,
});

export default MarkdownEditorLoader;
