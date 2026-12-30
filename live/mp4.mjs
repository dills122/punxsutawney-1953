// a plain mp4 file around the pictures
export function mp4({ w, h, size, keys, desc, fps = 60 }, data) {
  const u32 = (...n) => { const b = Buffer.alloc(4 * n.length); n.forEach((v, i) => b.writeUInt32BE(v, 4 * i)); return b }, u16 = (...n) => { const b = Buffer.alloc(2 * n.length); n.forEach((v, i) => b.writeUInt16BE(v, 2 * i)); return b }
  const box = (name, ...p) => { const b = Buffer.concat(p.map((x) => Buffer.from(x))); return Buffer.concat([u32(b.length + 8), Buffer.from(name, 'latin1'), b]) }, N = size.length, M = u32(65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000)
  const head = box('ftyp', 'isom', u32(512), 'isomiso2avc1mp41'), moov = (at) => box('moov', box('mvhd', u32(0, 0, 0, fps, N, 65536), u16(256, 0), u32(0, 0), M, u32(0, 0, 0, 0, 0, 0, 2)),
    box('trak', box('tkhd', u32(3, 0, 0, 1, 0, N, 0, 0), u16(0, 0, 0, 0), M, u32(w * 65536, h * 65536)), box('mdia', box('mdhd', u32(0, 0, 0, fps, N), u16(0x55c4, 0)), box('hdlr', u32(0, 0), 'vide', u32(0, 0, 0), 'pictures\0'),
      box('minf', box('vmhd', u32(1), u16(0, 0, 0, 0)), box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))), box('stbl', box('stsd', u32(0, 1), box('avc1', u32(0), u16(0, 1, 0, 0), u32(0, 0, 0), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), Buffer.alloc(32), u16(24, 65535), box('avcC', desc))),
        box('stts', u32(0, 1, N, 1)), box('stss', u32(0, keys.length, ...keys)), box('stsc', u32(0, 1, 1, N, 1)), box('stsz', u32(0, 0, N, ...size)), box('stco', u32(0, 1, at)))))))
  return Buffer.concat([head, moov(head.length + moov(0).length + 8), u32(data.length + 8), Buffer.from('mdat'), data])
}
