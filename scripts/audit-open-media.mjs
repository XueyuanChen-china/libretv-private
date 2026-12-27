import { readFile } from 'node:fs/promises';

const path = new URL('../src/lib/open-catalog-data.json', import.meta.url);
const catalog = JSON.parse(await readFile(path, 'utf8'));
const timeout = (ms) => AbortSignal.timeout(ms);
const checkResults = [];
const testOrigin = 'https://private-cinema.example';
const isArchiveHost = (hostname) => hostname === 'archive.org' || hostname.endsWith('.archive.org');

for (const item of catalog.items) {
  let metadata = null;
  let metadataError = '';
  try {
    const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(item.archiveId)}`, {
      signal: timeout(20_000),
      headers: { 'user-agent': 'LibreTV-open-media-audit/1.0' },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    metadata = await response.json();
  } catch (error) {
    metadataError = error instanceof Error ? error.message : String(error);
  }

  const archiveLicense = metadata?.metadata?.licenseurl || '';
  const licenseOk = archiveLicense === item.licenseUrl;
  const files = [
    { file: item.file, width: item.width, height: item.height, size: item.sizeBytes, label: '清晰版' },
    ...(item.lowFile
      ? [{ file: item.lowFile, width: item.lowWidth, height: item.lowHeight, size: item.lowSizeBytes, label: '省流版' }]
      : []),
  ];

  for (const expected of files) {
    const fileMetadata = metadata?.files?.find((file) => file.name === expected.file);
    const metadataFileOk = Boolean(
      fileMetadata &&
      Number(fileMetadata.width) === expected.width &&
      Number(fileMetadata.height) === expected.height &&
      Number(fileMetadata.size) === expected.size
    );
    const url = `https://archive.org/download/${encodeURIComponent(item.archiveId)}/${expected.file
      .split('/')
      .map(encodeURIComponent)
      .join('/')}`;
    let rangeOk = false;
    let status = 0;
    let contentType = '';
    let finalUrl = '';
    let contentRange = '';
    let cors = '';
    let redirectOk = true;
    let mediaError = '';

    try {
      let currentUrl = url;
      let response;
      for (let redirect = 0; redirect <= 5; redirect++) {
        response = await fetch(currentUrl, {
          redirect: 'manual',
          signal: timeout(30_000),
          headers: {
            Range: 'bytes=0-1023',
            Origin: testOrigin,
            'user-agent': 'LibreTV-open-media-audit/1.0',
          },
        });
        if (response.status < 300 || response.status >= 400) break;
        const location = response.headers.get('location');
        await response.body?.cancel();
        if (!location || redirect === 5) throw new Error('invalid or excessive redirect');
        const nextUrl = new URL(location, currentUrl);
        if (!isArchiveHost(nextUrl.hostname)) {
          redirectOk = false;
          throw new Error(`redirect host rejected: ${nextUrl.hostname}`);
        }
        currentUrl = nextUrl.href;
      }
      if (!response) throw new Error('no HTTP response');
      status = response.status;
      contentType = response.headers.get('content-type') || '';
      finalUrl = response.url;
      contentRange = response.headers.get('content-range') || '';
      cors = response.headers.get('access-control-allow-origin') || '';
      const bytes = new Uint8Array(await response.arrayBuffer());
      rangeOk =
        status === 206 &&
        bytes.length === 1024 &&
        contentType.toLowerCase().includes('video/mp4') &&
        /^bytes 0-1023\//i.test(contentRange) &&
        isArchiveHost(new URL(finalUrl).hostname);
    } catch (error) {
      mediaError = error instanceof Error ? error.message : String(error);
    }

    checkResults.push({
      title: item.title,
      variant: expected.label,
      rightsRecord: licenseOk ? 'match' : `mismatch (${archiveLicense || metadataError || 'missing'})`,
      fileMetadata: metadataFileOk ? `${expected.width}x${expected.height}, ${expected.size} bytes` : 'mismatch/missing',
      mp4Range: rangeOk
        ? `206, 1 KiB, video/mp4, ${cors ? `CORS=${cors}` : 'no CORS header; native video required'}`
        : `failed (${status || mediaError}; ${contentType}; ${contentRange}; CORS=${cors}; redirectOK=${redirectOk})`,
      url: finalUrl || url,
      codec: fileMetadata?.format || item.codec,
      durationSeconds: fileMetadata?.length ? Number(fileMetadata.length) : item.durationSeconds,
    });
  }
}

for (const result of checkResults) {
  console.log(`${result.title}\t${result.variant}\t${result.rightsRecord}\t${result.fileMetadata}\t${result.mp4Range}\t${result.codec}\t${result.durationSeconds}s`);
}

const failed = checkResults.filter(
  (result) => result.rightsRecord !== 'match' || result.fileMetadata === 'mismatch/missing' || !result.mp4Range.startsWith('206')
);
console.log(`\n${checkResults.length - failed.length}/${checkResults.length} file variants passed rights, IA metadata and Range checks.`);
if (failed.length) process.exitCode = 1;
