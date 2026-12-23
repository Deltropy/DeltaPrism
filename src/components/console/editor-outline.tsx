import { type Editor, useEditorState } from "@tiptap/react";
import { ListTree, PanelLeftClose } from "lucide-react";
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import {useSite} from '../theme-provider'
import { cn } from "@/lib/utils";

export function EditorOutline({
  editor,
  onCollapse,
}: {
  editor: Editor;
  onCollapse: () => void;
}) {
  const { locale } = useSite();
  const zh = locale.startsWith("zh");
  const headings = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const rows: { position: number; level: number; title: string }[] = [];
      current.state.doc.descendants((node, position) => {
        if (node.type.name === "heading" && node.textContent.trim()) {
          rows.push({ position: position + 1, level: Number(node.attrs.level), title: node.textContent });
        }
      });
      return rows;
    },
  });

  return (
    <nav
      aria-label={zh?'文章目录':'Outline'}
      className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] "
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--panel)] px-3 py-2">
        <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
          <ListTree className="h-3.5 w-3.5 shrink-0 text-[var(--dim)]" />
          <span className="truncate">{zh?'文章目录':'Outline'}</span>
          {headings.length > 0 && (
            <Badge className="px-1.5 py-0 font-mono text-[10px] tabular-nums">
              {headings.length}
            </Badge>
          )}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0"
          aria-label={zh ? "收起目录" : "Collapse outline"}
          title={zh ? "收起目录" : "Collapse outline"}
          onClick={onCollapse}
        >
          <PanelLeftClose className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="max-h-56 flex-1 space-y-0.5 overflow-y-auto px-2 py-2 ">
        {headings.length === 0 ? (
          <p className="px-2 py-3 text-[11.5px] leading-relaxed text-[var(--dim)]">
            {zh?'添加标题后可在这里跳转':'Add headings to navigate'}
          </p>
        ) : (
          headings.map(({ position, level, title }) => (
            <button
              type="button"
              key={position}
              title={title}
              onClick={() => {editor.chain().focus().setTextSelection(position).scrollIntoView().run();onCollapse()}}
              style={{ paddingInlineStart: 8 + Math.min(3, level - 1) * 10 }}
              className={cn(
                "block w-full cursor-pointer truncate rounded-md py-1.5 pr-2 text-start text-xs transition-colors hover:bg-[var(--panel)] hover:text-[var(--ink)]",
                level === 1 ? "font-medium text-[var(--ink)]" : "text-[var(--dim)]",
              )}
            >
              {title}
            </button>
          ))
        )}
      </div>
    </nav>
  );
}
