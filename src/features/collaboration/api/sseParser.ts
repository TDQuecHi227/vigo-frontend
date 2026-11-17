export interface SseFrame { event: string; data: string; id?: string }
/** Frames span arbitrary network chunks; CRLF can also be split between chunks. */
export class SseParser {
  private buffer = '';
  private data: string[] = [];
  private event = '';
  private frameSize = 0;
  private id: string | undefined;
  constructor(private readonly receive: (frame: SseFrame) => void) {}
  push(chunk: string) {
    this.buffer += chunk;
    if (this.buffer.length > 1_048_576) throw new Error('Sự kiện vượt quá kích thước cho phép.');
    while (true) {
      const index = this.buffer.search(/[\r\n]/);
      if (index < 0 || (this.buffer[index] === '\r' && index === this.buffer.length - 1)) return;
      const line = this.buffer.slice(0, index);
      this.frameSize += line.length;
      if (this.frameSize > 1_048_576) throw new Error('Sự kiện vượt quá kích thước cho phép.');
      const size = this.buffer.slice(index, index + 2) === '\r\n' ? 2 : 1;
      this.buffer = this.buffer.slice(index + size);
      if (!line) {
        if (this.data.length) this.receive({ event: this.event || 'message', data: this.data.join('\n'), id: this.id });
        this.data = []; this.event = ''; this.id = undefined; this.frameSize = 0;
      } else if (!line.startsWith(':')) {
        const colon = line.indexOf(':');
        const name = colon < 0 ? line : line.slice(0, colon);
        const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
        if (name === 'data') this.data.push(value);
        else if (name === 'event') this.event = value;
        else if (name === 'id' && !value.includes('\0')) this.id = value;
      }
    }
  }
}
