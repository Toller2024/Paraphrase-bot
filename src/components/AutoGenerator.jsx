import { useMemo, useState } from "react";

const DEMO_SEQUENCE = "1037291048372910563829104738291056382910473829105638291047";

export default function AutoGenerator() {
  const [sequence, setSequence] = useState(DEMO_SEQUENCE);
  const [analyzed, setAnalyzed] = useState(false);

  const stats = useMemo(() => {
    const digits = sequence.replace(/\D/g, "").slice(0, 5000);
    const counts = Array.from({ length: 10 }, (_, digit) => ({
      digit: String(digit),
      count: [...digits].filter((value) => value === String(digit)).length,
    }));
    const gaps = Array.from({ length: 10 }, (_, digit) => {
      const positions = [];
      [...digits].forEach((value, index) => {
        if (value === String(digit)) positions.push(index);
      });
      const intervals = positions.slice(1).map((position, index) => position - positions[index]);
      return {
        digit: String(digit),
        occurrences: positions.length,
        averageGap: intervals.length
          ? (intervals.reduce((sum, gap) => sum + gap, 0) / intervals.length).toFixed(1)
          : "—",
        maxGap: intervals.length ? Math.max(...intervals) : "—",
      };
    });
    return { digits, counts, gaps };
  }, [sequence]);

  const total = stats.digits.length;
  const repeated = stats.counts.filter((item) => item.count > 0).sort((a, b) => b.count - a.count)[0];

  return (
    <section className="panel" id="ultra-hunter">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">02 / ULTRA-HUNTER</p>
          <h2>Pattern &amp; sequence research</h2>
        </div>
        <span className="tag">ANALYSIS LAB</span>
      </div>
      <p className="simulation-intro">
        Inspect a supplied numeric sequence for digit frequency, repetition and spacing patterns.
        This research panel does not generate or search wallet recovery phrases, derive private keys,
        scan blockchain wallets, or claim to predict cryptographic outputs.
      </p>
      <label className="field-label" htmlFor="hunter-sequence">TEST SEQUENCE (DIGITS ONLY)</label>
      <textarea
        id="hunter-sequence"
        className="address-input"
        rows={4}
        value={sequence}
        onChange={(event) => { setSequence(event.target.value); setAnalyzed(false); }}
        placeholder="Paste a numeric sequence to analyze"
      />
      <button className="primary simulation-button" onClick={() => setAnalyzed(true)} disabled={!stats.digits.length}>
        Run sequence analysis <span>↗</span>
      </button>
      {analyzed && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><strong>{total}</strong><span>Digits analyzed</span></div>
            <div className="stat-card"><strong>{stats.counts.filter((item) => item.count > 0).length}/10</strong><span>Digits present</span></div>
            <div className="stat-card"><strong>{repeated?.digit ?? "—"}</strong><span>Most frequent digit</span></div>
            <div className="stat-card"><strong>{repeated?.count ?? 0}</strong><span>Occurrences of leader</span></div>
          </div>
          <div className="sample-results">
            <div className="results-heading"><strong>DIGIT FREQUENCY</strong><span>Observed values in supplied sequence</span></div>
            {stats.counts.map((item) => (
              <div className="check-row" key={item.digit}>
                <span>Digit {item.digit}</span>
                <b>{item.count} · {total ? ((item.count / total) * 100).toFixed(1) : "0.0"}%</b>
              </div>
            ))}
          </div>
          <div className="sample-results">
            <div className="results-heading"><strong>REPETITION &amp; GAP SUMMARY</strong><span>Descriptive statistics only</span></div>
            {stats.gaps.map((item) => (
              <div className="check-row" key={item.digit}>
                <span>Digit {item.digit} · {item.occurrences} occurrences</span>
                <b>Avg gap {item.averageGap} · Max {item.maxGap}</b>
              </div>
            ))}
          </div>
        </>
      )}
      <p className="simulation-footnote">
        Important: statistical repetition in a sample does not establish a weakness in a secure
        random-number generator and cannot reveal or predict a wallet phrase, private key, or funds.
        Use only data you are authorized to analyze.
      </p>
    </section>
  );
}
