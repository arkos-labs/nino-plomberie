// src/components/Logo.tsx — logo Nino Plomberie (goutte + ligne d'eau), version vectorielle
import { useId } from "react"

const DROP = "M24 3C24 3 9.5 18.5 9.5 30A14.5 14.5 0 0 0 38.5 30C38.5 18.5 24 3 24 3Z"

type Props = {
  /** Version pour fond sombre (pied de page) */
  dark?: boolean
  className?: string
  title?: string
}

export function LogoMark({ dark = false }: { dark?: boolean }) {
  const id = useId().replace(/:/g, "")
  const top = dark ? "#5F87B8" : "#284B7A"
  const bottom = dark ? "#3B659C" : "#1C3454"
  return (
    <>
      <clipPath id={`drop-${id}`}>
        <path d={DROP} />
      </clipPath>
      <g clipPath={`url(#drop-${id})`}>
        <rect width="48" height="48" fill={top} />
        <path d="M0 29q6-4 12 0t12 0t12 0t12 0V48H0Z" fill={bottom} />
        <path d="M0 29q6-4 12 0t12 0t12 0t12 0" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <path d="M17 22c1.5-3 3.5-6 5-8" stroke="#fff" strokeOpacity=".55" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </>
  )
}

export function Logo({ dark = false, className, title = "Nino Plomberie" }: Props) {
  const main = dark ? "#FFFFFF" : "#1C3454"
  const tag = dark ? "#FB923C" : "#EA580C"
  return (
    <svg
      viewBox="0 0 350 80"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title}
    >
      <svg x="0" y="6" width="68" height="68" viewBox="0 0 48 48">
        <LogoMark dark={dark} />
      </svg>
      <text x="83" y="44" fontFamily="Outfit, system-ui, sans-serif" fontSize="30" fontWeight="800" letterSpacing=".5" fill={main}>
        NINO PLOMBERIE
      </text>
      <text x="84" y="64" fontFamily="Outfit, system-ui, sans-serif" fontSize="11.5" fontWeight="600" letterSpacing="3.2" fill={tag}>
        PLOMBIER · CHAUFFAGISTE
      </text>
    </svg>
  )
}
