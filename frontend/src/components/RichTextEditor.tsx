import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { sanitizeNoteHtml } from "../utils/noteHelpers";

export interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  disabled?: boolean;
}

export const RichTextEditor = ({
  content,
  onChange,
  disabled = false,
}: RichTextEditorProps) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        strike: false,
      }),
    ],
    content: sanitizeNoteHtml(content),
    editable: !disabled,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor: activeEditor }) => {
      onChange(activeEditor.getHTML());
    },
  });

  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled, false);
    }
  }, [editor, disabled]);

  if (!editor) {
    return <div className="tiptap-loading">Loading editor...</div>;
  }

  return (
    <div className="tiptap-editor">
      <div className="tiptap-toolbar" role="toolbar" aria-label="Formatting options">
        <button
          type="button"
          className={`tiptap-btn${editor.isActive("bold") ? " tiptap-btn--active" : ""}`}
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("bold")}
          aria-label="Bold"
        >
          B
        </button>
        <button
          type="button"
          className={`tiptap-btn${editor.isActive("italic") ? " tiptap-btn--active" : ""}`}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("italic")}
          aria-label="Italic"
        >
          I
        </button>
        <button
          type="button"
          className={`tiptap-btn${
            editor.isActive("heading", { level: 2 }) ? " tiptap-btn--active" : ""
          }`}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          disabled={disabled}
          aria-pressed={editor.isActive("heading", { level: 2 })}
          aria-label="Heading"
        >
          H2
        </button>
        <button
          type="button"
          className={`tiptap-btn${
            editor.isActive("bulletList") ? " tiptap-btn--active" : ""
          }`}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("bulletList")}
          aria-label="Bullet list"
        >
          List
        </button>
        <button
          type="button"
          className={`tiptap-btn${
            editor.isActive("orderedList") ? " tiptap-btn--active" : ""
          }`}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("orderedList")}
          aria-label="Numbered list"
        >
          1. List
        </button>
        <button
          type="button"
          className={`tiptap-btn${
            editor.isActive("blockquote") ? " tiptap-btn--active" : ""
          }`}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("blockquote")}
          aria-label="Blockquote"
        >
          Quote
        </button>
        <button
          type="button"
          className={`tiptap-btn${editor.isActive("code") ? " tiptap-btn--active" : ""}`}
          onClick={() => editor.chain().focus().toggleCode().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("code")}
          aria-label="Inline code"
        >
          Code
        </button>
        <button
          type="button"
          className="tiptap-btn"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={disabled || !editor.can().undo()}
          aria-label="Undo"
        >
          Undo
        </button>
        <button
          type="button"
          className="tiptap-btn"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={disabled || !editor.can().redo()}
          aria-label="Redo"
        >
          Redo
        </button>
      </div>
      <EditorContent editor={editor} className="tiptap-content" />
    </div>
  );
};
