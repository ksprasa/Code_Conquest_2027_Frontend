import { Card, PageHeader } from "../components/ui";

export default function About() {
  return (
    <div className="container page">
      <PageHeader title="About Code Conquest" subtitle="A Battlecode-style AI programming competition." />
      <div className="prose">
        <p>
          Code Conquest challenges teams to write autonomous bots that compete on a grid map. There is no
          joystick and no mid-game input: once the match starts, your code is on its own.
        </p>
        <p>
          Every turn your rovers see a small window of the map, decide where to move, whether to mine,
          attack, or spawn reinforcements, and then everyone moves simultaneously. Good bots plan, predict
          and adapt.
        </p>
      </div>
      <div className="grid-3 section">
        <Card title="Who can enter">Students and enthusiasts. Teams of 1 to 4 people.</Card>
        <Card title="Format">Elo-paired 1v1 prelims, then a free-for-all final among the top teams.</Card>
        <Card title="Organisers">Placeholder: add the organising team, sponsors and logos here.</Card>
      </div>
    </div>
  );
}
