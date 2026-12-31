/** Minimal ZIP writer (stored entries). PNG and JPEG are already compressed. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(data: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = TABLE[(c ^ data[i]!) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function zip(files: { name: string; data: Uint8Array<ArrayBuffer> }[], date = new Date()): Blob {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const body: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let offset = 0;
  let dirSize = 0;

  for (const f of files) {
    const name = new TextEncoder().encode(f.name);
    // Fields shared by the local and central headers, from "version needed" to "extra length".
    const shared = new DataView(new ArrayBuffer(26));
    shared.setUint16(0, 20, true);
    shared.setUint16(2, 0x0800, true); // UTF-8 names
    shared.setUint16(6, time, true);
    shared.setUint16(8, day, true);
    shared.setUint32(10, crc32(f.data), true);
    shared.setUint32(14, f.data.length, true);
    shared.setUint32(18, f.data.length, true);
    shared.setUint16(22, name.length, true);

    body.push(new Uint8Array([0x50, 0x4b, 3, 4]), shared.buffer, name, f.data);

    const tail = new DataView(new ArrayBuffer(14));
    tail.setUint32(10, offset, true);
    directory.push(new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]), shared.buffer, tail.buffer, name);

    offset += 30 + name.length + f.data.length;
    dirSize += 46 + name.length;
  }

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...body, ...directory, end.buffer], { type: "application/zip" });
}
