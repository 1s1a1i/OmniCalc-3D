declare module "plotly.js-dist-min" {
  const Plotly: {
    newPlot: (
      root: HTMLElement | string,
      data: Record<string, unknown>[],
      layout?: Record<string, unknown>,
      config?: Record<string, unknown>
    ) => Promise<void>;
    purge: (root: HTMLElement | string) => void;
    react: (
      root: HTMLElement | string,
      data: Record<string, unknown>[],
      layout?: Record<string, unknown>,
      config?: Record<string, unknown>
    ) => Promise<void>;
  };
  export default Plotly;
}
