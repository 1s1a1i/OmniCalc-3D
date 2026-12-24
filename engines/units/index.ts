export interface UnitDef {
  id: string;
  label: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

export interface UnitCategory {
  id: string;
  name: string;
  units: UnitDef[];
}

const lin = (id: string, label: string, factor: number): UnitDef => ({
  id,
  label,
  toBase: (v) => v * factor,
  fromBase: (v) => v / factor,
});

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: "length",
    name: "Length",
    units: [
      lin("m", "Meter (m)", 1),
      lin("km", "Kilometer (km)", 1000),
      lin("cm", "Centimeter (cm)", 0.01),
      lin("mm", "Millimeter (mm)", 0.001),
      lin("mi", "Mile (mi)", 1609.344),
      lin("yd", "Yard (yd)", 0.9144),
      lin("ft", "Foot (ft)", 0.3048),
      lin("in", "Inch (in)", 0.0254),
      lin("nmi", "Nautical Mile", 1852),
    ],
  },
  {
    id: "area",
    name: "Area",
    units: [
      lin("m2", "Square Meter (m²)", 1),
      lin("km2", "Square Kilometer (km²)", 1e6),
      lin("cm2", "Square Centimeter (cm²)", 1e-4),
      lin("ha", "Hectare (ha)", 10000),
      lin("acre", "Acre", 4046.8564224),
      lin("ft2", "Square Foot (ft²)", 0.09290304),
      lin("in2", "Square Inch (in²)", 0.00064516),
    ],
  },
  {
    id: "volume",
    name: "Volume",
    units: [
      lin("l", "Liter (L)", 1),
      lin("ml", "Milliliter (mL)", 0.001),
      lin("m3", "Cubic Meter (m³)", 1000),
      lin("gal_us", "US Gallon", 3.785411784),
      lin("qt", "US Quart", 0.946352946),
      lin("cup", "US Cup", 0.2365882365),
      lin("fl_oz", "US Fluid Ounce", 0.0295735296),
    ],
  },
  {
    id: "mass",
    name: "Mass",
    units: [
      lin("kg", "Kilogram (kg)", 1),
      lin("g", "Gram (g)", 0.001),
      lin("mg", "Milligram (mg)", 1e-6),
      lin("t", "Metric Tonne (t)", 1000),
      lin("lb", "Pound (lb)", 0.45359237),
      lin("oz", "Ounce (oz)", 0.028349523125),
    ],
  },
  {
    id: "temperature",
    name: "Temperature",
    units: [
      { id: "c", label: "Celsius (°C)", toBase: (v) => v, fromBase: (v) => v },
      { id: "f", label: "Fahrenheit (°F)", toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
      { id: "k", label: "Kelvin (K)", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  {
    id: "speed",
    name: "Speed",
    units: [
      lin("ms", "m/s", 1),
      lin("kmh", "km/h", 1 / 3.6),
      lin("mph", "mph", 0.44704),
      lin("knot", "Knot", 0.514444444),
      lin("fts", "ft/s", 0.3048),
    ],
  },
  {
    id: "time",
    name: "Time",
    units: [
      lin("s", "Second (s)", 1),
      lin("ms", "Millisecond (ms)", 0.001),
      lin("min", "Minute (min)", 60),
      lin("h", "Hour (h)", 3600),
      lin("day", "Day", 86400),
      lin("week", "Week", 604800),
      lin("year", "Year (365.25d)", 31557600),
    ],
  },
  {
    id: "pressure",
    name: "Pressure",
    units: [
      lin("pa", "Pascal (Pa)", 1),
      lin("kpa", "Kilopascal (kPa)", 1000),
      lin("bar", "Bar", 1e5),
      lin("atm", "Atmosphere (atm)", 101325),
      lin("psi", "PSI", 6894.757293),
      lin("mmhg", "mmHg (Torr)", 133.322387),
    ],
  },
  {
    id: "energy",
    name: "Energy",
    units: [
      lin("j", "Joule (J)", 1),
      lin("kj", "Kilojoule (kJ)", 1000),
      lin("cal", "Calorie (cal)", 4.184),
      lin("kcal", "Kilocalorie (kcal)", 4184),
      lin("wh", "Watt-hour (Wh)", 3600),
      lin("kwh", "Kilowatt-hour (kWh)", 3.6e6),
      lin("ev", "Electronvolt (eV)", 1.602176634e-19),
    ],
  },
  {
    id: "power",
    name: "Power",
    units: [
      lin("w", "Watt (W)", 1),
      lin("kw", "Kilowatt (kW)", 1000),
      lin("mw", "Megawatt (MW)", 1e6),
      lin("hp", "Horsepower (hp)", 745.699872),
    ],
  },
  {
    id: "force",
    name: "Force",
    units: [
      lin("n", "Newton (N)", 1),
      lin("kn", "Kilonewton (kN)", 1000),
      lin("lbf", "Pound-force (lbf)", 4.448221615),
      lin("dyn", "Dyne", 1e-5),
    ],
  },
  {
    id: "frequency",
    name: "Frequency",
    units: [
      lin("hz", "Hertz (Hz)", 1),
      lin("khz", "Kilohertz (kHz)", 1e3),
      lin("mhz", "Megahertz (MHz)", 1e6),
      lin("ghz", "Gigahertz (GHz)", 1e9),
    ],
  },
  {
    id: "data",
    name: "Data Storage",
    units: [
      lin("b", "Byte (B)", 1),
      lin("kb", "Kilobyte (KB)", 1e3),
      lin("mb", "Megabyte (MB)", 1e6),
      lin("gb", "Gigabyte (GB)", 1e9),
      lin("tb", "Terabyte (TB)", 1e12),
      lin("kib", "Kibibyte (KiB)", 1024),
      lin("mib", "Mebibyte (MiB)", 1024 ** 2),
      lin("gib", "Gibibyte (GiB)", 1024 ** 3),
    ],
  },
  {
    id: "data_rate",
    name: "Data Transfer",
    units: [
      lin("bps", "bps", 1),
      lin("kbps", "Kbps", 1e3),
      lin("mbps", "Mbps", 1e6),
      lin("gbps", "Gbps", 1e9),
      lin("mbs", "MB/s", 8e6),
    ],
  },
  {
    id: "current",
    name: "Electric Current",
    units: [lin("a", "Ampere (A)", 1), lin("ma", "Milliampere (mA)", 0.001), lin("ka", "Kiloampere (kA)", 1000)],
  },
  {
    id: "voltage",
    name: "Voltage",
    units: [lin("v", "Volt (V)", 1), lin("mv", "Millivolt (mV)", 0.001), lin("kv", "Kilovolt (kV)", 1000)],
  },
  {
    id: "resistance",
    name: "Resistance",
    units: [lin("ohm", "Ohm (Ω)", 1), lin("kohm", "Kilohm (kΩ)", 1000), lin("mohm", "Megohm (MΩ)", 1e6)],
  },
  {
    id: "angle",
    name: "Angle",
    units: [
      lin("deg", "Degree (°)", 1),
      lin("rad", "Radian (rad)", 180 / Math.PI),
      lin("grad", "Gradian (grad)", 0.9),
      lin("turn", "Turn", 360),
    ],
  },
  {
    id: "fuel",
    name: "Fuel Economy",
    units: [
      lin("kml", "km/L", 1),
      lin("mpg_us", "MPG (US)", 0.425143707),
      { id: "l100km", label: "L/100km", toBase: (v) => (v === 0 ? 0 : 100 / v), fromBase: (v) => (v === 0 ? 0 : 100 / v) },
    ],
  },
];

export function convertUnit(categoryId: string, fromId: string, toId: string, value: number): number {
  const cat = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) throw new Error(`Unknown unit category: ${categoryId}`);
  const from = cat.units.find((u) => u.id === fromId);
  const to = cat.units.find((u) => u.id === toId);
  if (!from || !to) throw new Error(`Invalid unit conversion: ${fromId} -> ${toId}`);
  return to.fromBase(from.toBase(value));
}
