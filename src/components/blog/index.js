// Interactive pieces a blog post can place with a  !widget[name]  line in its content.
// Names must match src/data/blogWidgets.js (a test checks the two lists agree).
import BeginnerFish from './BeginnerFish'
import EvidenceCheck from './EvidenceCheck'
import FailureChart from './FailureChart'
import FishkeepingQuiz from './FishkeepingQuiz'
import KeyRules from './KeyRules'
import SuccessPlan from './SuccessPlan'
import TableOfContents from './TableOfContents'
import VideoLinks from './VideoLinks'

// Each widget receives { headings } (the post's "## " headings) in case it needs them.
export const blogWidgets = {
  toc: TableOfContents,
  'fishkeeping-quiz': FishkeepingQuiz,
  'key-rules': KeyRules,
  'beginner-evidence': EvidenceCheck,
  'failure-chart': FailureChart,
  'success-plan': SuccessPlan,
  'beginner-fish': BeginnerFish,
  'video-links': VideoLinks,
}
