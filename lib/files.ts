// Reads an attachment in the browser. Only its text is sent; the file itself never leaves the device.
export const FILE_LIMIT = 12_000;
export const ACCEPT = ".pdf,.txt,.md,.csv,.json,.js,.jsx,.ts,.tsx,.py,.java,.c,.h,.cpp,.cs,.go,.rs,.php,.sql,.html,.css,.yml,.yaml,.xml,.log";

export type Attachment = { name: string; text: string; cut: boolean };

async function pdfText(file: File) {
  // Loaded only when someone attaches a PDF.
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  const doc = await task.promise;
  let text = "";
  for (let n = 1; n <= doc.numPages && text.length <= FILE_LIMIT; n++) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    text += items.map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : "") : "")).join("") + "\n";
  }
  await task.destroy();
  return text;
}

export async function readAttachment(file: File): Promise<Attachment> {
  if (file.size > 5_000_000) throw new Error("That file is over 5 MB.");
  const pdf = /\.pdf$/i.test(file.name);
  const text = (pdf ? await pdfText(file) : await file.text()).trim();
  if (text.includes("\u0000")) throw new Error("That does not look like a text file.");
  if (!text) throw new Error(pdf ? "No text found in that PDF. Scanned pages cannot be read." : "That file is empty.");
  return { name: file.name.slice(0, 120), text: text.slice(0, FILE_LIMIT), cut: text.length > FILE_LIMIT };
}
