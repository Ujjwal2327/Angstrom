// The Word version, built in the browser from the same blocks as the preview.
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  ImageRun,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
} from "docx";
import { resumeBlocks } from "./blocks";
import { fitTech } from "./fit";

// Word units: 20 per point, 1440 per inch. Text sizes are in half points.
const PAGE = { width: 11906, height: 16838 };
const MARGIN = 680; // 12mm
const RIGHT = PAGE.width - MARGIN * 2;

const run = (r) => {
  const text = new TextRun({ text: r.text, bold: r.bold, italics: r.italic, size: r.size });
  return r.url ? new ExternalHyperlink({ link: r.url, children: [text] }) : text;
};

// Word needs pictures, so the icons already drawn in the preview become PNGs.
async function toPng(svg) {
  const copy = svg.cloneNode(true);
  copy.setAttribute("width", "64");
  copy.setAttribute("height", "64");
  copy.style.color = "#000";
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
  canvas.getContext("2d").drawImage(image, 0, 0, 64, 64);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return blob.arrayBuffer();
}

async function loadIcons() {
  const icons = {};
  for (const el of document.querySelectorAll(".resume-page [data-icon]")) {
    icons[el.dataset.icon] ||= await toPng(el.querySelector("svg"));
  }
  return icons;
}

function contact(item, icons) {
  const children = [new TextRun(item.text)];
  if (icons[item.icon]) {
    const picture = new ImageRun({ type: "png", data: icons[item.icon], transformation: { width: 11, height: 11 } });
    children.unshift(picture, new TextRun("\u00a0"));
  }
  return item.url ? [new ExternalHyperlink({ link: item.url, children })] : children;
}

// Word can break a line between an icon and its text, so the rows are set here.
function contactRows(items) {
  const rows = [[]];
  let length = 0;
  for (const item of items) {
    const size = item.text.length + 6;
    if (length && length + size > 100) {
      rows.push([]);
      length = 0;
    }
    rows.at(-1).push(item);
    length += size;
  }
  return rows;
}

function paragraph(block, icons) {
  const spacing = { before: block.gap ? 80 : 0 };
  const center = { alignment: AlignmentType.CENTER };
  switch (block.type) {
    case "name":
      return new Paragraph({ ...center, children: [run({ text: block.text, bold: true, size: 36 })] });
    case "headline":
      return new Paragraph({ ...center, children: [run({ text: block.text })] });
    case "contacts":
      return contactRows(block.items).map(
        (row) =>
          new Paragraph({
            ...center,
            children: row.flatMap((c, i) => [...(i ? [new TextRun("    ")] : []), ...contact(c, icons)]),
          }),
      );
    case "title":
      return new Paragraph({
        spacing: { before: 160, after: 60 },
        keepNext: true,
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 1, color: "000000" } },
        children: [run({ text: block.text, size: 26 })],
      });
    case "row":
      return new Paragraph({
        spacing,
        indent: { left: 200 },
        keepNext: block.keep,
        tabStops: [{ type: TabStopType.RIGHT, position: RIGHT }],
        children: [...block.left.map(run), new TextRun("\t"), ...block.right.map(run)],
      });
    case "bullet":
      return new Paragraph({ spacing, bullet: { level: 0 }, children: block.runs.map(run) });
    default:
      return new Paragraph({ spacing, indent: block.indent ? { left: 200 } : undefined, children: block.runs.map(run) });
  }
}

export async function resumeDocx(data) {
  const icons = await loadIcons();
  const doc = new Document({
    styles: { default: { document: { run: { font: "Calibri", size: 21 } } } },
    sections: [
      {
        properties: { page: { size: PAGE, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
        children: resumeBlocks(data, fitTech).flatMap((block) => paragraph(block, icons)),
      },
    ],
  });
  return Packer.toBlob(doc);
}
