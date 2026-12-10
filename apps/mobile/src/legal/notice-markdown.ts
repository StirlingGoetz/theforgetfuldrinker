// Pure display projection for the in-app third-party notice. The canonical
// legal text remains apps/mobile/THIRD_PARTY_NOTICES.md; this module only turns
// the Markdown formatting the notice generator emits into readable blocks. It
// never rewrites the contents of fenced license/notice texts.

export type NoticeBlock =
	| { kind: "heading"; level: 1 | 2 | 3 | 4; text: string }
	| { kind: "paragraph"; text: string }
	| { kind: "bullet"; text: string }
	| { kind: "code"; text: string };

const FENCE_OPEN = /^~{3,}text$/;
const FENCE_CLOSE = /^~{3,}$/;
const HTML_ANCHOR = /^<a id="[^"]*"><\/a>$/;
const HTML_COMMENT = /^<!--.*-->$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const TABLE_DIVIDER = /^\|?[\s:|-]+\|$/;
const TABLE_ROW = /^\|.*\|$/;
const BULLET = /^[-*]\s+(.*)$/;

function inline(text: string): string {
	return text
		.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
		.replace(/\*\*([^*]+)\*\*/g, "$1")
		.replace(/`([^`]+)`/g, "$1")
		.trim();
}

/**
 * Converts the notice Markdown into display blocks. Paragraph source line
 * breaks are reflowed with spaces; fenced license/notice text is preserved
 * verbatim. Formatting markers added by the notice generator (headings, table
 * separators, links, emphasis and inline-code ticks) are removed for display.
 */
export function parseNoticeMarkdown(source: string): NoticeBlock[] {
	const lines = source.replace(/\r\n?/g, "\n").split("\n");
	const blocks: NoticeBlock[] = [];
	let paragraph: string[] = [];
	let code: string[] | null = null;

	const flushParagraph = () => {
		const text = paragraph.join(" ").trim();
		if (text) blocks.push({ kind: "paragraph", text: inline(text) });
		paragraph = [];
	};

	for (const raw of lines) {
		const trimmed = raw.trim();

		if (code) {
			if (FENCE_CLOSE.test(trimmed)) {
				const text = code.join("\n").trim();
				if (text) blocks.push({ kind: "code", text });
				code = null;
			} else {
				code.push(raw);
			}
			continue;
		}

		if (FENCE_OPEN.test(trimmed)) {
			flushParagraph();
			code = [];
			continue;
		}
		if (!trimmed) {
			flushParagraph();
			continue;
		}
		if (HTML_ANCHOR.test(trimmed) || HTML_COMMENT.test(trimmed)) {
			flushParagraph();
			continue;
		}

		const heading = HEADING.exec(trimmed);
		if (heading) {
			flushParagraph();
			const level = Math.min(4, (heading[1] ?? "#").length) as 1 | 2 | 3 | 4;
			const text = inline(heading[2] ?? "");
			if (text) blocks.push({ kind: "heading", level, text });
			continue;
		}

		if (TABLE_DIVIDER.test(trimmed) && trimmed.includes("|")) {
			flushParagraph();
			continue;
		}
		if (TABLE_ROW.test(trimmed)) {
			flushParagraph();
			const cells = trimmed
				.slice(1, -1)
				.split("|")
				.map((cell) => inline(cell))
				.filter(Boolean);
			if (cells.length) blocks.push({ kind: "paragraph", text: cells.join(" · ") });
			continue;
		}

		const bullet = BULLET.exec(trimmed);
		if (bullet) {
			flushParagraph();
			const text = inline(bullet[1] ?? "");
			if (text) blocks.push({ kind: "bullet", text });
			continue;
		}

		paragraph.push(trimmed);
	}

	if (code) {
		const text = code.join("\n").trim();
		if (text) blocks.push({ kind: "code", text });
	}
	flushParagraph();
	return blocks;
}
