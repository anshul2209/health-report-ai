interface Props {
  years: string[]
  activeYear: string
  onSelect: (year: string) => void
}

export default function YearTabs({ years, activeYear, onSelect }: Props) {
  return (
    <div className="year-tabs">
      {years.map(y => (
        <button
          key={y}
          className={`year-tab${y === activeYear ? ' active' : ''}`}
          onClick={() => onSelect(y)}
        >
          {y}
        </button>
      ))}
    </div>
  )
}
