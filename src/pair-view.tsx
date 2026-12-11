import Link from 'next/link'
import type { PairModel } from './pair-copy'

export function PairLead({ model }: { model: PairModel }) {
  return (
    <header className="pair-lead">
      <p className="crumb">
        <Link href="/" prefetch={false}>
          Crypto Converter
        </Link>
        <span aria-hidden="true"> / </span>
        <a href={model.hub.href}>{model.hub.label}</a>
        <span aria-hidden="true"> / </span>
        <span>
          {model.from.label} to {model.to.label}
        </span>
      </p>
      <h1 className="pair-title">{model.h1}</h1>
      <p className="pair-answer">{model.answer}</p>
    </header>
  )
}

export function PairExtra({ model }: { model: PairModel }) {
  return (
    <>
      <section className="guide" aria-label={`${model.from.label} amounts in ${model.to.label}`}>
        <h2>
          {model.from.label} in {model.to.label}
        </h2>
        <table className="rate-table">
          <thead>
            <tr>
              <th scope="col">{model.from.label}</th>
              <th scope="col">{model.to.label}</th>
            </tr>
          </thead>
          <tbody>
            {model.rows.map((row) => (
              <tr key={row.amount}>
                <td>{row.amount}</td>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="guide" aria-label={`About ${model.from.label} to ${model.to.label}`}>
        <h2>Where this rate comes from</h2>
        {model.explainer.map((paragraph) => (
          <p className="guide-lead" key={paragraph}>
            {paragraph}
          </p>
        ))}
      </section>
      <section className="guide" aria-label="Questions">
        <h2>Questions</h2>
        <dl>
          {model.faq.map((item) => (
            <div key={item.question}>
              <dt>{item.question}</dt>
              <dd>{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="guide" aria-label="Related pairs">
        <h2>{model.reverse.label}</h2>
        <p className="guide-lead">
          <a href={model.reverse.href}>{model.reverse.label}</a>
        </p>
        <h2>{model.from.kind === 'coin' ? model.fromNote.titleName : model.toNote.titleName} in other currencies</h2>
        <ul className="pair-links">
          {model.sameCoin.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
        <h2>Other coins in {model.from.kind === 'fiat' ? model.fromNote.titleName : model.toNote.titleName}</h2>
        <ul className="pair-links">
          {model.sameCurrency.map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.label}</a>
            </li>
          ))}
        </ul>
        <p className="guide-lead">
          <Link href="/coins/" prefetch={false}>
            All coins
          </Link>
          {' · '}
          <Link href="/currencies/" prefetch={false}>
            All currencies
          </Link>
        </p>
      </section>
    </>
  )
}
