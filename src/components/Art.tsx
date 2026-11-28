import { SHAPES, shade, type ShapeId } from './shapes'

export default function Art({ shape, color, className }: { shape: ShapeId; color: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      {SHAPES[shape].map(([points, light], i) => (
        <polygon
          key={i}
          points={points}
          fill={shade(color, light)}
          stroke={shade(color, -0.45)}
          strokeWidth={0.6}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}
