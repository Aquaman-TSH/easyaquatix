// Names a blog post can use in a  !widget[name]  line. The components live in
// src/components/blog/index.js; scripts/fishkeeping-guide.test.mjs checks that every name used in
// a post is listed here. Keep this file free of JSX so Node can load it.

export const blogWidgetNames = [
  'toc',
  'fishkeeping-quiz',
  'key-rules',
  'beginner-evidence',
  'failure-chart',
  'success-plan',
  'beginner-fish',
  'video-links',
]
