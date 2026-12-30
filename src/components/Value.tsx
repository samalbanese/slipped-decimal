/** Shows text with stray spaces made visible, since they are often the whole problem. */
export function Value({ children }: { children: string }) {
  if (!children) return <i className="none">blank</i>;
  const [, before, text, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(children)!;
  const dots = (s: string) => s && <span title="A stray space">{"␣".repeat(s.length)}</span>;
  return (
    <>
      {dots(before)}
      {text}
      {dots(after)}
    </>
  );
}
