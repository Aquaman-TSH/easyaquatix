import { parseAnswer } from '../../services/supportAnswer'
import { restoreNames } from '../../services/supportLog'
import { textLink } from './fields'

function Inline({ tokens }) {
  return tokens.map((token, i) => {
    if (token.type === 'bold') return <strong key={i} className="font-semibold text-gray-900">{token.text}</strong>
    if (token.type === 'code') return <code key={i} className="px-1 py-0.5 rounded bg-gray-100 text-[0.9em] break-words">{token.text}</code>
    if (token.type === 'link') {
      return <a key={i} href={token.url} target="_blank" rel="noopener noreferrer" className={`${textLink} break-all`}>{token.url}</a>
    }
    if (token.type === 'guide') {
      return (
        <a key={i} href={token.url} target="_blank" rel="noopener noreferrer" className={`${textLink} text-xs`}>
          Guide: {token.title}
        </a>
      )
    }
    return <span key={i}>{token.text}</span>
  })
}

const Lines = ({ lines }) =>
  lines.map((tokens, i) => (
    <span key={i} className={i ? 'block mt-1' : undefined}>
      <Inline tokens={tokens} />
    </span>
  ))

/**
 * The assistant's reply. Built from data, never from HTML (see services/supportAnswer.js).
 * `names` puts the visitor's own names in place of labels such as device-1.
 */
export default function AnswerText({ message, names }) {
  return (
    <div className="space-y-3 leading-relaxed">
      {parseAnswer(restoreNames(message.text, names), message).map((block, i) => {
        if (block.type === 'p') return <p key={i}><Lines lines={block.lines} /></p>
        const List = block.type
        return (
          <List key={i} start={block.type === 'ol' ? block.start : undefined} className={`${block.type === 'ol' ? 'list-decimal' : 'list-disc'} pl-6 space-y-2`}>
            {block.items.map((item, j) => (
              <li key={j}>
                <Lines lines={item.lines} />
                {item.items.length > 0 && (
                  <ul className="list-disc pl-5 mt-1 space-y-1">
                    {item.items.map((tokens, k) => <li key={k}><Inline tokens={tokens} /></li>)}
                  </ul>
                )}
              </li>
            ))}
          </List>
        )
      })}
    </div>
  )
}
