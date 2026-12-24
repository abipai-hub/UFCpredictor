import { useId } from 'react'
import type { ProblemId } from '../types'

const WATER: Record<ProblemId, { top: number; fill: string; deep: string }> = {
  rust: { top: 14, fill: '#D98A4E', deep: '#A9502A' },
  smell: { top: 22, fill: '#C9DDB0', deep: '#9DBB84' },
  turbid: { top: 14, fill: '#E6DCC0', deep: '#C9B98C' },
  pressure: { top: 43, fill: '#9BE3DB', deep: '#4FC4B8' },
  outage: { top: 60, fill: '#fff', deep: '#fff' },
  accident: { top: 34, fill: '#9BE3DB', deep: '#4FC4B8' },
  ok: { top: 14, fill: '#9BE3DB', deep: '#3CCFC0' },
}

/** Проба воды: стакан показывает, что именно течёт из крана. */
export function Glass({ problem, className = '' }: { problem: ProblemId; className?: string }) {
  const { top, fill, deep } = WATER[problem]
  // id свои у каждого стакана: ссылка на такой же id в закрытой форме оставляет стакан пустым
  const id = useId()
  return (
    <svg viewBox="0 0 48 60" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`water-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={fill} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <clipPath id={`glass-${id}`}>
          <path d="M7 6h34l-4 48a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#glass-${id})`}>
        <rect width="48" height="60" fill="#F7FBFC" />
        <rect y={top} width="48" height="60" fill={`url(#water-${id})`} />
        {problem === 'rust' && (
          <g fill="#7A3416">
            <circle cx="17" cy="29" r="1.6" />
            <circle cx="29" cy="24" r="1.2" />
            <circle cx="24" cy="38" r="1.8" />
            <circle cx="32" cy="42" r="1.4" />
            <path d="M10 53q14-6 28 0v6H10z" />
          </g>
        )}
        {problem === 'turbid' && (
          <g fill="#fff" opacity=".55">
            <ellipse cx="19" cy="27" rx="8" ry="4" />
            <ellipse cx="30" cy="37" rx="8" ry="4" />
            <ellipse cx="18" cy="47" rx="6" ry="3" />
          </g>
        )}
        {problem === 'ok' && <path d="M15 20l2 28" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".8" />}
      </g>
      {problem === 'pressure' && (
        <g fill="#4FC4B8">
          <path d="M24 9c2.500 3.500 3.500 5 3.500 6.800a3.500 3.500 0 0 1-7 0c0-1.800 1-3.300 3.500-6.800z" />
          <path d="M24 25c1.800 2.500 2.500 3.600 2.500 4.900a2.500 2.500 0 0 1-5 0c0-1.300.7-2.400 2.500-4.900z" />
        </g>
      )}
      {problem === 'smell' && (
        <g fill="none" stroke="#6E8F55" strokeWidth="2" strokeLinecap="round">
          <path d="M17 17c-3-3 3-6 0-10M24 17c-3-3 3-6 0-10M31 17c-3-3 3-6 0-10" />
        </g>
      )}
      <path d="M7 6h34l-4 48a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3z" fill="none" stroke="#0B2545" strokeWidth="2" strokeLinejoin="round" />
      {problem === 'outage' && <path d="M17 24l14 14M31 24L17 38" stroke="#E5533D" strokeWidth="3" strokeLinecap="round" />}
      {problem === 'accident' && (
        <>
          <path d="M39 26l-7 5 5 5-6 6" fill="none" stroke="#E5533D" strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M42 40c2 2.700 3 4 3 5.300a3 3 0 0 1-6 0c0-1.300 1-2.600 3-5.300z" fill="#4FC4B8" stroke="#fff" />
        </>
      )}
    </svg>
  )
}
