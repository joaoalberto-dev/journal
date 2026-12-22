import "@blocknote/mantine/style.css";
import "./editor.css";

import { useEffect, useRef } from "react";
import type { PartialBlock } from "@blocknote/core";
import { pt } from "@blocknote/core/locales";
import { BlockNoteView } from "@blocknote/mantine";
import { useCreateBlockNote } from "@blocknote/react";
import type { EntryPayload } from "../db/entries";
import { blocksToText } from "../lib/blockText";
import { useTheme } from "../lib/theme";
import { editorTheme } from "./editorTheme";

const SAVE_DELAY_MS = 400;

const dictionary = {
  ...pt,
  placeholders: {
    ...pt.placeholders,
    emptyDocument: "Escreva algo, ou digite “/” para comandos…",
    default: "Digite “/” para comandos",
  },
};

interface EditorProps {
  initialContent?: unknown[];
  autoFocus?: boolean;
  /** Called (debounced) with the latest document whenever it changes. */
  onSave: (payload: EntryPayload) => void;
}

export function isEmptyDocument(blocks: unknown[]): boolean {
  return blocks.every((b) => {
    const block = b as { type?: string; content?: unknown; children?: unknown[] };
    return (
      block.type === "paragraph" &&
      (!Array.isArray(block.content) || block.content.length === 0) &&
      (!block.children || block.children.length === 0)
    );
  });
}

export function Editor({ initialContent, autoFocus, onSave }: EditorProps) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const editor = useCreateBlockNote({
    dictionary,
    initialContent:
      initialContent && initialContent.length > 0 ? (initialContent as PartialBlock[]) : undefined,
    trailingBlock: false,
  });

  // Keep the latest callback without re-subscribing.
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const timer = useRef<number | undefined>(undefined);
  const dirty = useRef(false);

  useEffect(() => {
    const flush = () => {
      window.clearTimeout(timer.current);
      if (!dirty.current) return;
      dirty.current = false;
      const content = editor.document as unknown[];
      onSaveRef.current({
        content,
        text: blocksToText(content),
        html: editor.blocksToHTMLLossy(editor.document),
      });
    };

    const unsubscribe = editor.onChange(() => {
      dirty.current = true;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, SAVE_DELAY_MS);
    });

    const onHide = () => document.visibilityState === "hidden" && flush();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      unsubscribe?.();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [editor]);

  useEffect(() => {
    if (autoFocus) editor.focus();
  }, [autoFocus, editor]);

  // BlockNote derives Mantine's color scheme from the OS when given a theme
  // object; keep it in sync with the app's own toggle instead.
  useEffect(() => {
    containerRef.current
      ?.querySelectorAll<HTMLElement>("[data-mantine-color-scheme]")
      .forEach((el) => el.setAttribute("data-mantine-color-scheme", theme));
  });

  return (
    <div className="editor" ref={containerRef}>
      <BlockNoteView editor={editor} theme={editorTheme} />
    </div>
  );
}
