/** Ambient types for Vite asset queries and the Buffer global installed at startup. */

interface ImportMeta {
  readonly url: string;
}

declare module '*?url' {
  const url: string;
  export default url;
}

declare module '*?inline' {
  const css: string;
  export default css;
}

declare module '*.css' {
  const css: string;
  export default css;
}

declare module '*.less' {
  const css: string;
  export default css;
}

declare module 'opentype.js' {
  interface ParsedFont {
    names?: { fullName?: { en?: string } };
    glyphs?: { length: number };
  }
  function parse(buffer: ArrayBuffer | ArrayBufferLike): ParsedFont;
  export default { parse };
}

declare module 'libheif-js/wasm-bundle' {
  interface HeifImage {
    get_width(): number;
    get_height(): number;
    display(data: ImageData, callback: (display: ImageData | null) => void): void;
  }
  class HeifDecoder {
    decode(data: Uint8Array): HeifImage[];
  }
  const libheif: { HeifDecoder: typeof HeifDecoder };
  export default libheif;
}

declare module 'utif' {
  interface IFD { width: number; height: number }
  function decode(buffer: ArrayBuffer): IFD[];
  function decodeImage(buffer: ArrayBuffer, ifd: IFD): void;
  function toRGBA8(ifd: IFD): Uint8Array;
  export default { decode, decodeImage, toRGBA8 };
}
