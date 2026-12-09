// These patterns cover concrete events that are easy to reverse in a Korean paraphrase.
const EVENTS = [
  { positive: /(?:열었|열렸|열리(?:자|고|는 순간)|열어 놓)/u,
    denied: /(?:열리지(?:는|도)? (?:않|못)|열지(?:는|도)? (?:않|못)|못 열|안 열|열 수 없|열리지도 않)/u,
    projected: /(?:열려고|열릴 줄|열 줄|열고 싶|열면)/u },
  { positive: /(?:만났|만나(?:서|자|고 나서)|마주쳤|다시 만났)/u,
    denied: /(?:만나지(?:는|도)? (?:않|못)|못 만났|안 만났|만날 수 없|마주치지 않)/u,
    projected: /(?:만나려고|만날 줄|만나고 싶|만나면)/u },
  { positive: /(?:탔|타고 (?:갔|왔|이동|출발|떠났)|타서 (?:갔|왔|이동|출발|떠났)|올라탔|탑승했)/u,
    denied: /(?:타지(?:는|도)? (?:않|못)|못 탔|올라타지(?:는|도)? (?:않|못)|탑승하지 (?:않|못)|탈 수 없)/u,
    projected: /(?:타려고|탈 줄|타고 싶|타면|탑승하려)/u },
  { positive: /(?:놓았|놓쳤|놓아(?:서|주)|손을 뗐|(?<!내려|올려|적어|해)놓고(?! 싶))/u,
    denied: /(?:놓지(?:는|도)? (?:않|못)|안 놓|놓치지 않|손을 떼지 않)/u,
    projected: /(?:놓으려고|놓을 줄|놓고 싶)/u },
  { positive: /(?:쏟아졌|쏟았|엎질렀|쏟아지(?:고|자))/u,
    denied: /(?:쏟아지지(?:는|도)? (?:않|못)|쏟지 (?:않|못)|엎지르지 않)/u,
    projected: /(?:쏟아질 줄|쏟아질 것|쏟을 뻔)/u },
  { positive: /(?:연결됐|연결되었|연결되자|연결되고|통화했)/u,
    denied: /(?:연결되지 (?:않|못)|연결이 (?:되지 않|안 됐)|통화하지 (?:않|못))/u,
    projected: /(?:연결될 줄|연결되길|연결되면|통화하려)/u },
  { positive: /(?:건넜|건너(?:서|자|고 나서)|건너편에 도착)/u,
    denied: /(?:건너지 (?:않|못)|건널 수 없|못 건넜)/u,
    projected: /(?:건너려고|건너려|건널 줄|건너고 싶)/u },
] as const;

function polarity(text: string, event: (typeof EVENTS)[number]) {
  return {
    positive: event.positive.test(text),
    denied: event.denied.test(text),
    projected: event.projected.test(text),
  };
}

export function hasEventPolarityConflict(source: string[], claim: string): boolean {
  return EVENTS.some(event => {
    const asserted = polarity(claim, event);
    if ((!asserted.positive && !asserted.denied) || (asserted.positive && asserted.denied)) return false;
    const actual = source.map(text => polarity(text, event));
    const present = actual.some(state => state.positive);
    const absent = actual.some(state => state.denied);
    return (asserted.positive && !present && (absent || actual.some(state => state.projected))) ||
      (asserted.denied && present && !absent);
  });
}
