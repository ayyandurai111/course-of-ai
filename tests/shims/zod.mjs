// Tiny zod stand-in: just enough to validate tool arguments like zod would.
class T {
  constructor(kind, extra = {}) {
    Object.assign(this, { kind, optional_: false, ...extra });
  }
  int() {
    return new T(this.kind, { ...this, isInt: true });
  }
  max(n) {
    return new T(this.kind, { ...this, max_: n });
  }
  min(n) {
    return new T(this.kind, { ...this, min_: n });
  }
  optional() {
    return new T(this.kind, { ...this, optional_: true });
  }
  parse(v, path = "value") {
    if (v === undefined) {
      if (this.optional_) return undefined;
      throw new Error(`${path}: Required`);
    }
    if (this.kind === "string" && typeof v !== "string")
      throw new Error(`${path}: Expected string`);
    if (
      this.kind === "string" &&
      this.max_ !== undefined &&
      v.length > this.max_
    )
      throw new Error(
        `${path}: Too big: expected string to have <=${this.max_} characters`,
      );
    if (this.kind === "boolean" && typeof v !== "boolean")
      throw new Error(`${path}: Expected boolean`);
    if (this.kind === "number") {
      if (typeof v !== "number") throw new Error(`${path}: Expected number`);
      if (this.isInt && !Number.isInteger(v))
        throw new Error(`${path}: Expected integer`);
      if (this.max_ !== undefined && v > this.max_)
        throw new Error(
          `${path}: Too big: expected number to be <=${this.max_}`,
        );
      if (this.min_ !== undefined && v < this.min_)
        throw new Error(
          `${path}: Too small: expected number to be >=${this.min_}`,
        );
    }
    if (this.kind === "array") {
      if (!Array.isArray(v)) throw new Error(`${path}: Expected array`);
      if (this.max_ !== undefined && v.length > this.max_)
        throw new Error(
          `${path}: Too big: expected array to have <=${this.max_} items`,
        );
      return v.map((x, i) => this.item.parse(x, `${path}[${i}]`));
    }
    if (this.kind === "object") {
      const out = {};
      for (const [k, t] of Object.entries(this.shape)) {
        const x = t.parse(v?.[k], k);
        if (x !== undefined) out[k] = x;
      }
      return out;
    }
    return v;
  }
}
export const z = {
  string: () => new T("string"),
  number: () => new T("number"),
  boolean: () => new T("boolean"),
  object: (shape) => new T("object", { shape }),
  array: (item) => new T("array", { item }),
  toJSONSchema(t) {
    if (t.kind === "object") {
      const properties = {},
        required = [];
      for (const [k, s] of Object.entries(t.shape)) {
        properties[k] = z.toJSONSchema(s);
        if (!s.optional_) required.push(k);
      }
      return { type: "object", properties, required };
    }
    if (t.kind === "boolean") return { type: "boolean" };
    if (t.kind === "array")
      return { type: "array", items: z.toJSONSchema(t.item) };
    return {
      type: t.kind === "number" ? (t.isInt ? "integer" : "number") : "string",
    };
  },
};
