// Keep natural wrapping and explicit line breaks. Only the inner spans move.
export default function Reveal({ as: Tag = "h2", text, emphasis, ...props }) {
  return (
    <Tag {...props}>
      {text.split("\n").map((line, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {line.split(/(\s+)/).map((word, j) => word.trim() ? (
            <span className="l-word" key={j}>
              <span>{word === emphasis ? <em>{word}</em> : word}</span>
            </span>
          ) : word)}
        </span>
      ))}
    </Tag>
  );
}
