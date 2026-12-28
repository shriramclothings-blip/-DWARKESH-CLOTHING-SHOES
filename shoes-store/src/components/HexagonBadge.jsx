export default function HexagonBadge({ children, className = '', stroke, fill = '#fff' }) {
  return (
    <span className={`hex ${className}`}>
      <svg className="hx" viewBox="0 0 100 112" aria-hidden="true">
        <path
          className="hx-path"
          d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
          fill={fill}
          stroke={stroke || 'var(--hexS)'}
          strokeWidth="8"
          strokeLinejoin="round"
        />
      </svg>
      {children}
    </span>
  );
}
