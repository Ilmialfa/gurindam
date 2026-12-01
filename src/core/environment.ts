import { GurindamError, GurindamValue } from "./values.js";

interface Binding {
  mutable: boolean;
  value: GurindamValue;
}

export class Environment {
  private readonly values = new Map<string, Binding>();

  constructor(readonly parent?: Environment) {}

  define(name: string, value: GurindamValue, mutable: boolean): void {
    this.values.set(name, { mutable, value });
  }

  hasOwn(name: string): boolean {
    return this.values.has(name);
  }

  get(name: string, line = 0, col = 0): GurindamValue {
    const found = this.values.get(name);
    if (found) return found.value;
    if (this.parent) return this.parent.get(name, line, col);
    throw new GurindamError(
      `Namo '${name}' tak ditemui.`,
      `Pastikan '${name}' sudah dideklarasikan dengan \`taghuk\`, \`tetap\`, \`buat\`, atau \`ghupo\`.`,
      line,
      col
    );
  }

  assign(name: string, value: GurindamValue, line = 0, col = 0): void {
    const found = this.values.get(name);
    if (found) {
      if (!found.mutable) {
        throw new GurindamError(
          `Tak biso mengubah nilai tetapan '${name}'.`,
          `Variabel '${name}' dideklarasikan dengan \`tetap\`, jadi nilainyo malar.`,
          line,
          col
        );
      }
      found.value = value;
      return;
    }
    if (this.parent) {
      this.parent.assign(name, value, line, col);
      return;
    }
    throw new GurindamError(
      `Namo '${name}' belum dideklarasikan sebelum diisi nilai.`,
      `Tambahkan \`taghuk ${name} = ...\` terlebih dahulu.`,
      line,
      col
    );
  }

  exportMap(): Record<string, GurindamValue> {
    const out: Record<string, GurindamValue> = {};
    for (const [k, b] of this.values.entries()) {
      out[k] = b.value;
    }
    return out;
  }
}
