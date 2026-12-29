/** Картинка 3D-модели из public/3d (создаёт tools/render3d.mjs). Украшение, поэтому без описания. */
export function Render({ name, className, eager }: { name: string; className?: string; eager?: boolean }) {
  return <img src={`/3d/${name}.webp?v=2`} width={640} height={640} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} className={className} />;
}
