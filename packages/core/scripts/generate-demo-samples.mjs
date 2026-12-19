import { mkdir, writeFile } from 'node:fs/promises';
import { sampleDirs } from './sample-dirs.mjs';

const samples = new Map();

samples.set('sample.md', '# Office Viewer\n\n这是 Markdown 样例。\n\n- Word / Excel / PowerPoint\n- PDF / EPUB / 图片\n');
samples.set('sample.csv', 'name,score\nAda,98\nLin,87\n');
samples.set('sample.tsv', 'name\tscore\nAda\t98\n');
samples.set('sample.html', '<!doctype html><meta charset="utf-8"><title>sample</title><h1>HTML sample</h1><p>沙箱预览</p>');
samples.set('sample.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80"><rect width="240" height="80" fill="#e8f1ff"/><text x="16" y="48" font-size="24" fill="#1a73e8">SVG sample</text></svg>');
samples.set('sample.txt', '纯文本样例\nOffice Viewer\n');
samples.set('sample.json', JSON.stringify({ name: 'office-viewer', formats: ['docx', 'xlsx', 'pdf'] }, null, 2));
samples.set('sample.ini', '[viewer]\nreadonly=false\ntheme=light\n');
samples.set('sample.toml', 'title = "office-viewer"\ncount = 3\n');
samples.set('sample.conf', 'theme=light\nreadonly=false\n');
samples.set('sample.http', 'GET https://example.com/report.docx HTTP/1.1\nAccept: */*\n');
samples.set('sample.pdf', minimalPdf('Office Viewer PDF sample'));
samples.set('sample.png', Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
));

const { default: JSZip } = await import('jszip');
samples.set('sample.zip', await zipBytes(JSZip, {
  'readme.txt': 'zip sample',
  'nested/note.md': '# inside zip',
}));
samples.set('sample.docx', await minimalDocx(JSZip, 'Office Viewer Word 样例。标题一用于大纲。'));
samples.set('sample.xlsx', await minimalXlsx());
samples.set('sample.xmind', await minimalXmind(JSZip));

async function writeAll() {
  for (const dir of sampleDirs) {
    await mkdir(dir, { recursive: true });
    for (const [name, body] of samples) {
      await writeFile(`${dir}/${name}`, body);
    }
  }
  console.log(`wrote ${samples.size} samples into ${sampleDirs.length} demo folders`);
}

await writeAll();

async function zipBytes(JSZip, files) {
  const zip = new JSZip();
  for (const [name, text] of Object.entries(files)) zip.file(name, text);
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function minimalDocx(JSZip, text) {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`);
  zip.folder('_rels').file('.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`);
  zip.folder('word').file('document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>样例标题</w:t></w:r></w:p>
    <w:p><w:r><w:t>${text}</w:t></w:r></w:p>
  </w:body>
</w:document>`);
  zip.folder('word').file('styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/></w:style>
</w:styles>`);
  zip.folder('word').folder('_rels').file('document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`);
  return zip.generateAsync({ type: 'nodebuffer' });
}

async function minimalXlsx() {
  const XLSX = await import('xlsx');
  const sheet = XLSX.utils.aoa_to_sheet([
    ['name', 'score'],
    ['Ada', 98],
    ['Lin', 87],
  ]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Scores');
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' });
}

async function minimalXmind(JSZip) {
  const zip = new JSZip();
  zip.file('content.json', JSON.stringify([{
    id: 'sheet-1',
    title: '示例',
    rootTopic: {
      id: 'root',
      title: '中心主题',
      children: {
        attached: [
          { id: 'branch-md', title: 'Markdown' },
          { id: 'branch-xmind', title: '可编辑导图' },
        ],
      },
    },
  }]));
  zip.file('metadata.json', JSON.stringify({ creator: { name: 'Office Viewer' } }));
  zip.file('manifest.json', JSON.stringify({
    'file-entries': { 'content.json': {}, 'metadata.json': {} },
  }));
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

function minimalPdf(message) {
  const stream = `BT /F1 24 Tf 72 720 Td (${message}) Tj ET`;
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];
  let body = '%PDF-1.4\n';
  const offsets = [0];
  for (const object of objects) {
    offsets.push(body.length);
    body += `${object}\n`;
  }
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n`;
  body += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) body += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return body;
}
