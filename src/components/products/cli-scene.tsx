import { motion } from 'motion/react'
import { ChevronRight, Terminal } from 'lucide-react'

const commands = [
  ['sync ./docs --kb notes', 'updated: 1    skipped: 0', 'lease.md    +1'],
  ['search "lease timeout" --kb notes', 'lease.md    v1', 'The lease timeout is 30 seconds.'],
  ['doc history lease.md --kb notes', 'external_id: lease.md', 'versions: v2 → v1'],
]

export function CliScene({ step }: { step: number }) {
  const [command, ...output] = commands[step]
  return (
    <div className="dp-terminal">
      <div className="dp-terminal-bar">
        <Terminal size={17} /> ~/project <span>● ● ●</span>
      </div>
      <div className="dp-session" key={step}>
        <div className="flex items-start gap-2">
          <ChevronRight className="mt-1 shrink-0 text-emerald-300" size={16}/>
          <p>
            {('deltarag ' + command).split('').map((letter, i) => (
              <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                transition={{ duration: .02, delay: i * .023 }}>{letter}</motion.span>
            ))}
          </p>
        </div>
        {output.map((line, i) => (
          <motion.p key={line} className="pl-6 text-emerald-200"
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: .023 * (command.length + 10) + i * .16 }}>
            {line}
          </motion.p>
        ))}
        <p className="mt-4 flex items-center gap-2 text-emerald-300">
          <ChevronRight size={16}/><span className="dp-cursor">▌</span>
        </p>
      </div>
    </div>
  )
}
