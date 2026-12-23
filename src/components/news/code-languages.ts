import { common } from 'lowlight'
import powershell from 'highlight.js/lib/languages/powershell'
import dockerfile from 'highlight.js/lib/languages/dockerfile'
import dos from 'highlight.js/lib/languages/dos'
import dart from 'highlight.js/lib/languages/dart'
import groovy from 'highlight.js/lib/languages/groovy'
import scala from 'highlight.js/lib/languages/scala'
import nginx from 'highlight.js/lib/languages/nginx'
import elixir from 'highlight.js/lib/languages/elixir'
import haskell from 'highlight.js/lib/languages/haskell'
import matlab from 'highlight.js/lib/languages/matlab'

export const codeLanguages = {
  languages: { ...common, powershell, dockerfile, dos, dart, groovy, scala, nginx, elixir, haskell, matlab },
  aliases: {
    javascript: ['jsx', 'mjs', 'cjs'],
    typescript: ['tsx', 'mts', 'cts'],
    bash: ['sh', 'zsh', 'shell'],
    powershell: ['ps1', 'pwsh'],
    python: ['py', 'python3'],
    dos: ['bat', 'cmd'],
    xml: ['html', 'vue', 'svg'],
    cpp: ['c++'],
    csharp: ['c#'],
    dockerfile: ['docker'],
  },
  plainText: ['mermaid', 'math', 'metrics', 'text', 'txt', 'plaintext'],
  detect: true,
  // Keep the auto-detection pass small for live previews.
  subset: ['python', 'javascript', 'typescript', 'bash', 'json', 'sql', 'java', 'cpp', 'go', 'rust', 'xml', 'css'],
}
