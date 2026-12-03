export function SvgIcon({ svg, size = 34 }) {
  if (!svg) return null;
  return (
    <div
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      dangerouslySetInnerHTML={{
        __html: String(svg).replace("<svg ", `<svg width="${size}" height="${size}" `),
      }}
    />
  );
}
