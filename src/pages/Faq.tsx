import { PageHeader } from "../components/ui";

const faqs: [string, string][] = [
  ["How big can a team be?", "2 or 3 members."],
  ["Which languages are supported?", "Python and C++."],
  ["When does registration close?", "Registration stays open until prelims end on Dec 10."],
  ["Can I change my bot during the competition?", "Yes. Upload up to 6 times an hour (we keep your newest 20) and choose which one is active; your active submission is used for your ranked matches."],
  ["How is Elo calculated?", "Standard Elo with a starting rating of 1200. Details TBD."],
  ["Is there prize money?", "Placeholder: add prize details here."],
];

export default function Faq() {
  return (
    <div className="container page narrow">
      <PageHeader title="FAQ" />
      <div className="faq">
        {faqs.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </div>
    </div>
  );
}
