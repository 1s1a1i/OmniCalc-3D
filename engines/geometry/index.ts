export interface GeometryMetric {
  label: string;
  value: number;
  formula: string;
}

export type ShapeId =
  | "circle"
  | "triangle"
  | "rectangle"
  | "square"
  | "trapezoid"
  | "cube"
  | "cuboid"
  | "cylinder"
  | "cone"
  | "sphere"
  | "pyramid"
  | "hemisphere"
  | "ellipsoid";

export function computeGeometry(shape: ShapeId, p: Record<string, number>): GeometryMetric[] {
  const PI = Math.PI;
  const r = p.r ?? 3;
  const h = p.h ?? 5;
  const a = p.a ?? 4;
  const b = p.b ?? 3;
  const c = p.c ?? 2;

  switch (shape) {
    case "circle":
      return [
        { label: "Area", value: PI * r * r, formula: "πr²" },
        { label: "Circumference", value: 2 * PI * r, formula: "2πr" },
        { label: "Diameter", value: 2 * r, formula: "2r" },
      ];
    case "triangle": {
      const hyp = Math.hypot(a, h);
      return [
        { label: "Area", value: 0.5 * a * h, formula: "½bh" },
        { label: "Right Perimeter", value: a + h + hyp, formula: "b + h + √(b²+h²)" },
      ];
    }
    case "rectangle":
      return [
        { label: "Area", value: a * b, formula: "a·b" },
        { label: "Perimeter", value: 2 * (a + b), formula: "2(a+b)" },
        { label: "Diagonal", value: Math.hypot(a, b), formula: "√(a²+b²)" },
      ];
    case "square":
      return [
        { label: "Area", value: a * a, formula: "a²" },
        { label: "Perimeter", value: 4 * a, formula: "4a" },
        { label: "Diagonal", value: a * Math.SQRT2, formula: "a√2" },
      ];
    case "trapezoid":
      return [
        { label: "Area", value: 0.5 * (a + b) * h, formula: "½(a+b)h" },
      ];
    case "cube":
      return [
        { label: "Volume", value: a ** 3, formula: "a³" },
        { label: "Surface Area", value: 6 * a * a, formula: "6a²" },
        { label: "Space Diagonal", value: a * Math.sqrt(3), formula: "a√3" },
      ];
    case "cuboid":
      return [
        { label: "Volume", value: a * b * h, formula: "a·b·h" },
        { label: "Surface Area", value: 2 * (a * b + b * h + a * h), formula: "2(ab+bh+ah)" },
        { label: "Space Diagonal", value: Math.sqrt(a * a + b * b + h * h), formula: "√(a²+b²+h²)" },
      ];
    case "cylinder":
      return [
        { label: "Volume", value: PI * r * r * h, formula: "πr²h" },
        { label: "Lateral Area", value: 2 * PI * r * h, formula: "2πrh" },
        { label: "Total Surface Area", value: 2 * PI * r * (r + h), formula: "2πr(r+h)" },
      ];
    case "cone": {
      const s = Math.hypot(r, h);
      return [
        { label: "Volume", value: (1 / 3) * PI * r * r * h, formula: "⅓πr²h" },
        { label: "Slant Height", value: s, formula: "√(r²+h²)" },
        { label: "Total Surface Area", value: PI * r * (r + s), formula: "πr(r+s)" },
      ];
    }
    case "sphere":
      return [
        { label: "Volume", value: (4 / 3) * PI * r ** 3, formula: "(4/3)πr³" },
        { label: "Surface Area", value: 4 * PI * r * r, formula: "4πr²" },
        { label: "Diameter", value: 2 * r, formula: "2r" },
      ];
    case "pyramid": {
      const slant = Math.hypot(a / 2, h);
      return [
        { label: "Volume", value: (1 / 3) * a * a * h, formula: "⅓a²h" },
        { label: "Surface Area", value: a * a + 2 * a * slant, formula: "a² + 2a·l" },
      ];
    }
    case "hemisphere":
      return [
        { label: "Volume", value: (2 / 3) * PI * r ** 3, formula: "(2/3)πr³" },
        { label: "Curved Area", value: 2 * PI * r * r, formula: "2πr²" },
        { label: "Total Surface Area", value: 3 * PI * r * r, formula: "3πr²" },
      ];
    case "ellipsoid":
      return [
        { label: "Volume", value: (4 / 3) * PI * a * b * c, formula: "(4/3)πabc" },
        {
          label: "Approx. Surface Area",
          value: 4 * PI * Math.pow((Math.pow(a * b, 1.6) + Math.pow(a * c, 1.6) + Math.pow(b * c, 1.6)) / 3, 1 / 1.6),
          formula: "Knud Thomsen",
        },
      ];
  }
}
