export default function Card({ children, className = '', onClick }) {
  return (
    <div
      onClick={onClick}
      className={`bg-bg-card border border-border rounded-xl p-5 transition-colors hover:bg-bg-card-hover ${className}`}
    >
      {children}
    </div>
  )
}
