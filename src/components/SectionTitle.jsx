export default function SectionTitle({ eyebrow, title, subtitle }) {
  return (
    <div className="mb-12 max-w-2xl sm:mb-16">
      <div className="mb-4 flex items-center gap-3">
        <span className="h-px w-10 bg-accent" />
        <span className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">{eyebrow}</span>
      </div>
      <h2 className="font-display text-4xl font-bold uppercase leading-[1.05] text-white sm:text-6xl">{title}</h2>
      {subtitle && <p className="mt-5 text-base text-muted sm:text-lg">{subtitle}</p>}
    </div>
  )
}
