import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n";
import type { LegalSection } from "@/i18n/es";

function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <h1 className="font-shout text-[clamp(2.25rem,10vw,3.75rem)]">{title}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{intro}</p>
      <div className="mt-8 space-y-8 text-[17px] leading-relaxed [&_h2]:font-shout [&_h2]:text-3xl [&_li]:ml-5 [&_li]:list-disc [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:space-y-1.5">
        {children}
      </div>
    </article>
  );
}

/** Visible marker for data only the site owner can provide. Never disguised as final. */
function Pending({ what }: { what: string }) {
  const { m } = useI18n();
  return <mark className="rounded bg-gold px-1.5 py-0.5 font-semibold text-ink">{m.legal.pending(what)}</mark>;
}

function Section({ s }: { s: LegalSection }) {
  return (
    <section>
      <h2>{s.h}</h2>
      {s.p?.map((text) => <p key={text}>{text}</p>)}
      {s.li && (
        <ul>
          {s.li.map(([lead, text]) => (
            <li key={text}>
              {lead && <strong>{lead} </strong>}
              {text}
            </li>
          ))}
        </ul>
      )}
      {s.after?.map((text) => <p key={text}>{text}</p>)}
    </section>
  );
}

export function Privacy() {
  const { m } = useI18n();
  const t = m.legal.privacy;
  return (
    <LegalPage title={t.title} intro={t.intro}>
      <section>
        <h2>{t.controllerTitle}</h2>
        <p>
          {t.controllerA} <Pending what={t.controllerName} />. {t.controllerB} <Pending what={t.controllerEmail} />.
        </p>
      </section>
      {t.sections.map((s) => <Section key={s.h} s={s} />)}
    </LegalPage>
  );
}

export function Terms() {
  const { m } = useI18n();
  const t = m.legal.terms;
  return (
    <LegalPage title={t.title} intro={t.intro}>
      {t.sections.map((s) => <Section key={s.h} s={s} />)}
      <section>
        <h2>{t.moreTitle}</h2>
        <p>
          {t.moreA} <Link to="/privacidad" className="font-semibold text-berry-ink underline underline-offset-2">{t.moreLink}</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
